import { LOCAL_ATTRACTIONS, LOCAL_FOOD, LOCAL_HOTELS, resolveCityKey } from "./data.js";
import { parseOpeningHours, timeToMinutes, haversineKm } from "./geo.js";
import type { GeneratedPlan, PlanActivity } from "./types.js";

const MAX_SWAP_DISTANCE_KM = 6;

function allActivities(plan: GeneratedPlan): PlanActivity[] {
  return plan.dayByDay.flatMap((d) => d.activities);
}

function recomputeTotals(plan: GeneratedPlan) {
  const total = allActivities(plan).reduce((sum, a) => sum + a.cost, 0);
  plan.estimatedTotalCost = Math.floor(total + plan.hotelOptions.reduce((s, h) => s + h.pricePerNight, 0) * Math.max(1, plan.durationDays - 1));
  plan.remainingBudget = Math.max(0, plan.totalBudget - plan.estimatedTotalCost);
  plan.budgetOptimization.remainingDifference = plan.remainingBudget;
}

/** Swap the costliest same-category activities for cheaper equivalents until the plan fits the budget. */
export function applyBudgetTradeDown(plan: GeneratedPlan): GeneratedPlan {
  recomputeTotals(plan);
  if (plan.estimatedTotalCost <= plan.totalBudget) return plan;

  const cityKey = resolveCityKey(plan.destination);
  const foodPool = (LOCAL_FOOD[cityKey] || LOCAL_FOOD.Bangalore).slice().sort((a, b) => a.cost - b.cost);
  const attractionPool = (LOCAL_ATTRACTIONS[cityKey] || LOCAL_ATTRACTIONS.Bangalore).slice().sort((a, b) => a.cost - b.cost);
  const hotelPool = (LOCAL_HOTELS[cityKey] || LOCAL_HOTELS.Bangalore).slice().sort((a, b) => a.price - b.price);

  // A single pricey hotel can blow the whole budget on its own — downgrade it first.
  const hotel = plan.hotelOptions[0];
  if (hotel) {
    let guardHotel = 0;
    while (plan.estimatedTotalCost > plan.totalBudget && guardHotel < hotelPool.length) {
      const cheaperHotel = hotelPool.find((h) => h.price < hotel.pricePerNight && h.name !== hotel.hotelName);
      if (!cheaperHotel) break;
      plan.budgetOptimization.suggestions.push({
        originalCost: hotel.pricePerNight,
        optimizedCost: cheaperHotel.price,
        itemCategory: "Hotel",
        suggestionText: `Swapped ${hotel.hotelName} for ${cheaperHotel.name} to stay within budget, saving ₹${hotel.pricePerNight - cheaperHotel.price}/night.`,
        alternativeItemName: cheaperHotel.name,
        isApplied: true,
      });
      hotel.hotelName = cheaperHotel.name;
      hotel.pricePerNight = cheaperHotel.price;
      hotel.rating = cheaperHotel.rating;
      hotel.amenities = cheaperHotel.amenities;
      hotel.lat = cheaperHotel.lat;
      hotel.lon = cheaperHotel.lon;
      recomputeTotals(plan);
      guardHotel++;
    }
  }

  const usedNames = new Set(allActivities(plan).map((a) => a.location));
  let guard = 0;
  const suggestions = plan.budgetOptimization.suggestions;

  while (plan.estimatedTotalCost > plan.totalBudget && guard < 40) {
    guard++;
    const costly = allActivities(plan)
      .filter((a) => a.cost > 0 && (a.type === "Food" || a.type === "Sightseeing" || a.type === "Shopping"))
      .sort((a, b) => b.cost - a.cost)[0];
    if (!costly) break;

    const pool: { name: string; cost: number; lat?: number; lon?: number }[] = costly.type === "Food" ? foodPool : attractionPool;
    const cheaper = pool.find((p) => {
      if (p.cost >= costly.cost || usedNames.has(p.name)) return false;
      if (costly.lat !== undefined && costly.lon !== undefined && p.lat !== undefined && p.lon !== undefined) {
        return haversineKm({ lat: p.lat, lon: p.lon }, { lat: costly.lat, lon: costly.lon }) <= MAX_SWAP_DISTANCE_KM;
      }
      return true;
    });

    if (cheaper) {
      const original = costly.cost;
      suggestions.push({
        originalCost: original,
        optimizedCost: cheaper.cost,
        itemCategory: costly.type,
        suggestionText: `Swapped ${costly.location} for ${cheaper.name} to stay within budget, saving ₹${original - cheaper.cost}.`,
        alternativeItemName: cheaper.name,
        isApplied: true,
      });
      costly.activity = costly.activity.replace(costly.location, cheaper.name);
      costly.location = cheaper.name;
      costly.cost = cheaper.cost;
      if ("lat" in cheaper && cheaper.lat !== undefined) {
        costly.lat = cheaper.lat;
        costly.lon = cheaper.lon;
      }
      usedNames.add(cheaper.name);
    } else {
      costly.cost = Math.floor(costly.cost * 0.85);
    }
    recomputeTotals(plan);
  }

  return plan;
}

/** Ensure no activity is scheduled outside its place's opening hours. */
export function swapClosedPlaces(plan: GeneratedPlan): GeneratedPlan {
  const cityKey = resolveCityKey(plan.destination);
  const attractionPool = LOCAL_ATTRACTIONS[cityKey] || LOCAL_ATTRACTIONS.Bangalore;
  const usedNames = new Set(allActivities(plan).map((a) => a.location));

  plan.dayByDay.forEach((day) => {
    day.activities.forEach((act) => {
      if (act.type !== "Sightseeing" && act.type !== "Shopping") return;
      const window = parseOpeningHours(act.openingHours);
      if (!window) return;
      const scheduledMin = timeToMinutes(act.time);
      if (scheduledMin >= window.openMin && scheduledMin <= window.closeMin) return;

      const alt = attractionPool.find((a) => {
        if (usedNames.has(a.name)) return false;
        if (act.lat !== undefined && act.lon !== undefined && haversineKm(a, { lat: act.lat, lon: act.lon }) > MAX_SWAP_DISTANCE_KM) return false;
        const altWindow = parseOpeningHours(a.openingHours);
        return altWindow && scheduledMin >= altWindow.openMin && scheduledMin <= altWindow.closeMin;
      });

      if (alt) {
        usedNames.delete(act.location);
        act.activity = act.activity.replace(act.location, alt.name);
        act.location = alt.name;
        act.cost = alt.cost;
        act.openingHours = alt.openingHours;
        act.indoor = alt.indoor;
        act.type = alt.category === "Shopping" ? "Shopping" : "Sightseeing";
        act.lat = alt.lat;
        act.lon = alt.lon;
        usedNames.add(alt.name);
      } else {
        act.warning = "This spot may be closed at the scheduled time — consider checking ahead.";
      }
    });
  });

  recomputeTotals(plan);
  return plan;
}

/** Swap outdoor activities for indoor alternatives when a weather warning is active. */
export function swapForWeather(plan: GeneratedPlan, weatherAlertActive: boolean): GeneratedPlan {
  if (!weatherAlertActive) return plan;
  const cityKey = resolveCityKey(plan.destination);
  const indoorPool = (LOCAL_ATTRACTIONS[cityKey] || LOCAL_ATTRACTIONS.Bangalore).filter((a) => a.indoor);
  const usedNames = new Set(allActivities(plan).map((a) => a.location));

  plan.dayByDay.forEach((day) => {
    day.activities.forEach((act) => {
      if (act.type !== "Sightseeing" || act.indoor) return;
      const alt = indoorPool.find((a) => {
        if (usedNames.has(a.name)) return false;
        if (act.lat !== undefined && act.lon !== undefined && haversineKm(a, { lat: act.lat, lon: act.lon }) > MAX_SWAP_DISTANCE_KM) return false;
        return true;
      });
      if (alt) {
        usedNames.delete(act.location);
        act.activity = `Weather swap: Visit ${alt.name}`;
        act.location = alt.name;
        act.cost = alt.cost;
        act.indoor = true;
        act.openingHours = alt.openingHours;
        act.weatherConstraint = "Indoor - weather independent";
        act.type = alt.category === "Shopping" ? "Shopping" : "Sightseeing";
        act.lat = alt.lat;
        act.lon = alt.lon;
        usedNames.add(alt.name);
      } else {
        act.warning = "Outdoor plan — weather conditions may affect this stop.";
      }
    });
  });

  recomputeTotals(plan);
  return plan;
}

/** Annotate stops likely to be crowded rather than silently failing. */
export function flagOvercrowding(plan: GeneratedPlan): GeneratedPlan {
  plan.dayByDay.forEach((day) => {
    day.activities.forEach((act) => {
      if (act.expectedCrowd === "High" && (act.type === "Sightseeing" || act.type === "Shopping")) {
        const scheduledMin = timeToMinutes(act.time);
        if (scheduledMin >= 11 * 60) {
          act.warning = act.warning || "Popular spot — expect queues, consider an earlier visit.";
        }
      }
    });
  });
  return plan;
}

/** Cap total scheduled hours per day; mark overflow stops as optional. */
export function capDaylightHours(plan: GeneratedPlan): GeneratedPlan {
  const MAX_MINUTES = 11 * 60;
  plan.dayByDay.forEach((day) => {
    if (!day.activities.length) return;
    const firstMin = timeToMinutes(day.activities[0].time);
    let lastMin = firstMin;
    day.activities.forEach((act) => {
      const start = timeToMinutes(act.time);
      lastMin = Math.max(lastMin, start);
    });
    if (lastMin - firstMin > MAX_MINUTES) {
      for (let i = day.activities.length - 1; i >= 0; i--) {
        const act = day.activities[i];
        if (act.type === "Sightseeing" || act.type === "Shopping") {
          act.warning = "Optional — may not fit comfortably within the day's available hours.";
          break;
        }
      }
    }
  });
  return plan;
}

/** Propose (but don't force) one optional cheaper swap per category, for the user to apply manually. */
export function proposeOptionalSavings(plan: GeneratedPlan): GeneratedPlan {
  const cityKey = resolveCityKey(plan.destination);
  const foodPool = (LOCAL_FOOD[cityKey] || LOCAL_FOOD.Bangalore).slice().sort((a, b) => a.cost - b.cost);
  const activities = allActivities(plan);

  (["Food", "Sightseeing"] as const).forEach((category) => {
    const pool = category === "Food" ? foodPool : (LOCAL_ATTRACTIONS[cityKey] || LOCAL_ATTRACTIONS.Bangalore).slice().sort((a, b) => a.cost - b.cost);
    const costliest = activities.filter((a) => a.type === category && a.cost > 0).sort((a, b) => b.cost - a.cost)[0];
    if (!costliest) return;
    const cheaper = pool.find((p) => p.cost < costliest.cost && p.name !== costliest.location);
    if (!cheaper) return;
    plan.budgetOptimization.suggestions.push({
      originalCost: costliest.cost,
      optimizedCost: cheaper.cost,
      itemCategory: category,
      suggestionText: `Swap ${costliest.location} for ${cheaper.name} to save ₹${costliest.cost - cheaper.cost}.`,
      alternativeItemName: cheaper.name,
      isApplied: false,
    });
  });

  return plan;
}

export function runPostprocess(plan: GeneratedPlan, opts: { weatherAlertActive?: boolean } = {}): GeneratedPlan {
  swapClosedPlaces(plan);
  swapForWeather(plan, Boolean(opts.weatherAlertActive));
  flagOvercrowding(plan);
  capDaylightHours(plan);
  applyBudgetTradeDown(plan);
  proposeOptionalSavings(plan);
  return plan;
}
