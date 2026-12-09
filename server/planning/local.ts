import { LOCAL_ATTRACTIONS, LOCAL_FOOD, LOCAL_HOTELS, CITY_CENTERS, resolveCityKey, type AttractionRecord, type FoodRecord, type HotelRecord } from "./data.js";
import { buildTransportLeg, minutesToTime, nearestNeighborOrder, haversineKm } from "./geo.js";
import type { GeneratedPlan, PlanActivity, PlanDay, PlanningInputs } from "./types.js";

function parseDurationMinutes(duration: string): number {
  const hourMatch = duration.match(/([\d.]+)\s*hour/);
  const minMatch = duration.match(/([\d.]+)\s*min/);
  if (hourMatch) return Math.round(parseFloat(hourMatch[1]) * 60);
  if (minMatch) return Math.round(parseFloat(minMatch[1]));
  return 60;
}

function crowdFor(popularity: number): "Low" | "Medium" | "High" {
  if (popularity >= 90) return "High";
  if (popularity >= 70) return "Medium";
  return "Low";
}

function wakeStartMinutes(wake: PlanningInputs["wakeTimePreference"]): number {
  if (wake === "Early") return 6 * 60 + 30;
  if (wake === "Late") return 9 * 60 + 30;
  return 8 * 60;
}

function paceCount(pace: PlanningInputs["pace"], isEdgeDay: boolean): number {
  const base = pace === "Relaxed" ? 3 : pace === "Packed" ? 7 : 5;
  return isEdgeDay ? Math.max(1, Math.round(base * 0.4)) : base;
}

interface DayBuildParams {
  dayNumber: number;
  isFirstDay: boolean;
  isLastDay: boolean;
  attractionsForDay: AttractionRecord[];
  foodForDay: FoodRecord[];
  includeSnack: boolean;
  destination: string;
  inputs: PlanningInputs;
  cityCenter: { lat: number; lon: number };
}

function buildDay(params: DayBuildParams): PlanDay {
  const { dayNumber, attractionsForDay, foodForDay, includeSnack, destination, inputs, cityCenter } = params;
  const activities: PlanActivity[] = [];
  const wake = inputs.wakeTimePreference;
  let cursor = wakeStartMinutes(wake);
  let continuousActiveMinutes = 0;
  let lastPoint = cityCenter;
  let totalWalkKm = 0;

  const isAfterDark = (min: number) => min >= 19 * 60 || min < 6 * 60;

  const pushLeg = (distanceKm: number) => {
    const leg = buildTransportLeg(distanceKm, isAfterDark(cursor), inputs.safetyFlag, inputs.mobilityConstraint);
    cursor += leg.estMinutes;
    totalWalkKm += leg.distanceKm;
    return leg;
  };

  const snapToWindow = (windowStartHour: number, windowStartMin: number) => {
    const windowStart = windowStartHour * 60 + windowStartMin;
    if (cursor < windowStart) cursor = windowStart;
  };

  // Breakfast
  snapToWindow(8 + (wake === "Early" ? -1 : wake === "Late" ? 1 : 0), 0);
  const breakfast = foodForDay[0];
  const breakfastLeg = pushLeg(0.4);
  activities.push({
    id: `act-${dayNumber}-food-breakfast-${Math.random().toString(36).slice(2, 7)}`,
    time: minutesToTime(cursor),
    activity: `Breakfast at ${breakfast.name}`,
    location: breakfast.name,
    cost: breakfast.cost,
    duration: "45 mins",
    type: "Food",
    walkingDistanceMeters: Math.round(breakfastLeg.distanceKm * 1000),
    expectedCrowd: "High",
    weatherConstraint: "Indoor dining",
    bookingStatus: "not_required",
    openingHours: "07:00-11:00",
    indoor: true,
    lat: lastPoint.lat,
    lon: lastPoint.lon,
    transportFromPrevious: breakfastLeg,
    bufferMinutesAfter: 5,
  });
  cursor += parseDurationMinutes("45 mins") + 5;

  const half = Math.ceil(attractionsForDay.length / 2);
  const morningSights = attractionsForDay.slice(0, half);
  const afternoonSights = attractionsForDay.slice(half);

  const placeSight = (att: AttractionRecord) => {
    const distance = haversineKm(lastPoint, att);
    const leg = pushLeg(distance);
    lastPoint = att;
    const durationMin = parseDurationMinutes(att.duration);
    const queueBuffer = 12;
    continuousActiveMinutes += durationMin;
    let restBuffer = 0;
    if (continuousActiveMinutes >= 90) {
      restBuffer = 12;
      continuousActiveMinutes = 0;
    }
    activities.push({
      id: `${att.id}-d${dayNumber}-${Math.random().toString(36).slice(2, 7)}`,
      time: minutesToTime(cursor),
      activity: `Visit ${att.name}`,
      location: att.name,
      cost: att.cost,
      duration: att.duration,
      type: att.category === "Shopping" ? "Shopping" : "Sightseeing",
      walkingDistanceMeters: Math.round(leg.distanceKm * 1000),
      expectedCrowd: crowdFor(att.popularity),
      weatherConstraint: att.indoor ? "Indoor - weather independent" : "Requires clear weather - outdoors",
      bookingStatus: att.cost > 100 ? "available" : "not_required",
      openingHours: att.openingHours,
      indoor: att.indoor,
      lat: att.lat,
      lon: att.lon,
      transportFromPrevious: leg,
      bufferMinutesAfter: queueBuffer + restBuffer,
    });
    cursor += durationMin + queueBuffer + restBuffer;
  };

  morningSights.forEach(placeSight);

  // Lunch
  snapToWindow(13, 0);
  const lunch = foodForDay[1] ?? foodForDay[0];
  const lunchLeg = pushLeg(0.4);
  activities.push({
    id: `act-${dayNumber}-food-lunch-${Math.random().toString(36).slice(2, 7)}`,
    time: minutesToTime(cursor),
    activity: `Lunch at ${lunch.name}`,
    location: lunch.name,
    cost: lunch.cost,
    duration: "1 hour",
    type: "Food",
    walkingDistanceMeters: Math.round(lunchLeg.distanceKm * 1000),
    expectedCrowd: "Medium",
    weatherConstraint: "Indoor dining",
    bookingStatus: "not_required",
    openingHours: "12:00-15:30",
    indoor: true,
    lat: lastPoint.lat,
    lon: lastPoint.lon,
    transportFromPrevious: lunchLeg,
    bufferMinutesAfter: 5,
  });
  cursor += 60 + 5;
  continuousActiveMinutes = 0;

  afternoonSights.forEach((att, idx) => {
    placeSight(att);
    if (includeSnack && idx === Math.floor(afternoonSights.length / 2) && foodForDay[2]) {
      const snack = foodForDay[2];
      const snackLeg = pushLeg(0.3);
      activities.push({
        id: `act-${dayNumber}-food-snack-${Math.random().toString(36).slice(2, 7)}`,
        time: minutesToTime(cursor),
        activity: `Snack stop at ${snack.name}`,
        location: snack.name,
        cost: snack.cost,
        duration: "30 mins",
        type: "Food",
        walkingDistanceMeters: Math.round(snackLeg.distanceKm * 1000),
        expectedCrowd: "High",
        weatherConstraint: "Indoor dining",
        bookingStatus: "not_required",
        indoor: true,
        lat: lastPoint.lat,
        lon: lastPoint.lon,
        transportFromPrevious: snackLeg,
        bufferMinutesAfter: 5,
      });
      cursor += 30 + 5;
    }
  });

  // Dinner
  snapToWindow(19, 30);
  const dinner = foodForDay[foodForDay.length - 1];
  const dinnerLeg = pushLeg(0.5);
  activities.push({
    id: `act-${dayNumber}-food-dinner-${Math.random().toString(36).slice(2, 7)}`,
    time: minutesToTime(cursor),
    activity: `Dinner at ${dinner.name}`,
    location: dinner.name,
    cost: dinner.cost,
    duration: "1.5 hours",
    type: "Food",
    walkingDistanceMeters: Math.round(dinnerLeg.distanceKm * 1000),
    expectedCrowd: "Medium",
    weatherConstraint: "Indoor dining",
    bookingStatus: "not_required",
    openingHours: "19:00-22:30",
    indoor: true,
    lat: lastPoint.lat,
    lon: lastPoint.lon,
    transportFromPrevious: dinnerLeg,
    bufferMinutesAfter: 0,
  });

  return {
    dayNumber,
    title: `Day ${dayNumber} in ${destination}`,
    date: dayNumber === 1 ? "Today" : `Day ${dayNumber}`,
    activities,
  };
}

export function generateOptimizedPlansLocal(inputs: PlanningInputs): GeneratedPlan[] {
  const safeDays = Math.max(1, Number(inputs.durationDays) || 1);
  const safeBudget = Math.max(1000, Number(inputs.budget) || 5000);
  const cityKey = resolveCityKey(inputs.destination);

  const rawAttractions = LOCAL_ATTRACTIONS[cityKey] || LOCAL_ATTRACTIONS.Bangalore;
  const rawFood = LOCAL_FOOD[cityKey] || LOCAL_FOOD.Bangalore;
  const rawHotels = LOCAL_HOTELS[cityKey] || LOCAL_HOTELS.Bangalore;

  const cityCenter = CITY_CENTERS[cityKey] || CITY_CENTERS.Bangalore;

  let foodPool = [...rawFood];
  if (inputs.foodPreference === "Vegetarian" || inputs.foodPreference === "Veg") {
    const vegOnly = rawFood.filter((f) => f.type === "Veg");
    if (vegOnly.length) foodPool = vegOnly;
  }

  const planTypes: GeneratedPlan["planType"][] = ["A", "B", "C", "D", "E"];
  const plans: GeneratedPlan[] = [];

  planTypes.forEach((pType) => {
    let planName = "";
    let score = 90;
    let recommendedTransport = "Cab";
    let pros: string[] = [];
    let cons: string[] = [];
    let selectedHotel: HotelRecord = rawHotels[0];
    let selectedFood = [...foodPool];
    let selectedAttractions = [...rawAttractions];
    const includeSnack = pType === "D" || pType === "A";

    if (pType === "A") {
      planName = "Maximum Attractions";
      score = 96;
      recommendedTransport = "Auto Rickshaw / Bike Rental";
      pros = ["Maximum tourist landmark coverage", "Highly active and packed daily schedule", "Excellent for first-time visitors"];
      cons = ["Can be physically exhausting", "Highest entry ticket expenses"];
      selectedHotel = rawHotels.find((h) => h.type === "Mid-range") || rawHotels[0];
    } else if (pType === "B") {
      planName = "Least Cost";
      score = 88;
      recommendedTransport = "Public Bus / Metro Rail";
      pros = ["Extremely light on the wallet", "Durable savings for budget backpackers", "Uses authentic local transit links"];
      cons = ["Requires additional walking & schedules waiting", "No luxury amenities or AC coaches included"];
      selectedAttractions = rawAttractions.filter((a) => a.cost <= 50);
      if (selectedAttractions.length < 3) selectedAttractions = [...rawAttractions];
      selectedHotel = rawHotels.find((h) => h.type === "Budget") || rawHotels[0];
      selectedFood = foodPool.map((f) => ({ ...f, cost: Math.floor(f.cost * 0.6) }));
    } else if (pType === "C") {
      planName = "Relaxed Trip";
      score = 91;
      recommendedTransport = "Chauffeur AC Cab";
      pros = ["Very smooth, family-friendly pacing", "Generous leisure and hotel rest hours", "Minimized walking footprint"];
      cons = ["Misses multiple secondary sightseeing spots"];
      selectedHotel = rawHotels.find((h) => h.type === "Premium") || rawHotels.find((h) => h.type === "Mid-range") || rawHotels[0];
      const premiumFood = foodPool.filter((f) => f.cost >= 150);
      if (premiumFood.length) selectedFood = premiumFood;
    } else if (pType === "D") {
      planName = "Food Lover";
      score = 94;
      recommendedTransport = "Walk & Metro";
      pros = ["Explores high-rated legendary food heritage", "Includes native snack & street food tasting crawls", "Perfect blend of sights and dining"];
      cons = ["Highly indulgent menu"];
      selectedFood = [...foodPool].sort((a, b) => b.rating - a.rating);
      selectedHotel = rawHotels.find((h) => h.type === "Mid-range") || rawHotels[0];
    } else {
      planName = "Photography Special";
      score = 95;
      recommendedTransport = "Rental Two-Wheeler";
      pros = ["Aesthetic landmarks and high-ground viewpoints", "Timed perfectly around beautiful golden sun hours", "Ideal for content creators and photo walks"];
      cons = ["Requires early wake-up calls for beautiful sunrise shoots"];
      selectedHotel = rawHotels.find((h) => h.type === "Mid-range") || rawHotels[0];
    }

    // Always sequence geographically (anchored near the city center, not an outlier) so a
    // day's stops stay in one zone; must-see places are pulled to the front of the queue.
    selectedAttractions = nearestNeighborOrder(selectedAttractions, cityCenter);
    if (inputs.mustSee.length) {
      const mustSeeMatches = selectedAttractions.filter((a) =>
        inputs.mustSee.some((m) => a.name.toLowerCase().includes(m.toLowerCase()))
      );
      const rest = selectedAttractions.filter((a) => !mustSeeMatches.includes(a));
      selectedAttractions = [...mustSeeMatches, ...rest];
    }

    const dayByDay: PlanDay[] = [];
    let attractionCursor = 0;
    for (let d = 1; d <= safeDays; d++) {
      const isFirstDay = d === 1;
      const isLastDay = d === safeDays;
      let count = paceCount(inputs.pace, isFirstDay || isLastDay);
      if (pType === "A") count += 2;
      if (pType === "C") count = Math.max(1, count - 2);
      const attractionsForDay: AttractionRecord[] = [];
      for (let i = 0; i < count; i++) {
        attractionsForDay.push(selectedAttractions[attractionCursor % selectedAttractions.length]);
        attractionCursor++;
      }
      const foodForDay = [
        selectedFood[(d * 4 - 4) % selectedFood.length],
        selectedFood[(d * 4 - 3) % selectedFood.length],
        selectedFood[(d * 4 - 2) % selectedFood.length],
        selectedFood[(d * 4 - 1) % selectedFood.length],
      ];
      dayByDay.push(
        buildDay({
          dayNumber: d,
          isFirstDay,
          isLastDay,
          attractionsForDay,
          foodForDay,
          includeSnack,
          destination: inputs.destination,
          inputs,
          cityCenter,
        })
      );
    }

    let runningCost = 0;
    let walkingDistanceKm = 0;
    dayByDay.forEach((day) => {
      day.activities.forEach((act) => {
        runningCost += act.cost;
        if (act.transportFromPrevious) walkingDistanceKm += act.transportFromPrevious.distanceKm;
      });
    });
    const hotelCostTotal = selectedHotel.price * Math.max(1, safeDays - 1);
    runningCost += hotelCostTotal;

    const estimatedTotalCost = Math.floor(runningCost);
    const remainingBudget = Math.max(0, safeBudget - estimatedTotalCost);
    const attractionsCount = dayByDay.reduce(
      (sum, d) => sum + d.activities.filter((a) => a.type === "Sightseeing" || a.type === "Shopping").length,
      0
    );

    plans.push({
      tripId: `trip-${pType}-${Date.now()}`,
      planType: pType,
      planName,
      currentLocation: inputs.currentLocation,
      destination: inputs.destination,
      totalBudget: safeBudget,
      durationDays: safeDays,
      travelStyle: pType === "B" ? "Budget" : pType === "C" ? "Relaxed" : inputs.travelStyle,
      estimatedTotalCost,
      remainingBudget,
      dayByDay,
      walkingDistanceKm: Math.round(walkingDistanceKm * 10) / 10,
      attractionsCount,
      pros,
      cons,
      overallScore: score,
      recommendedTransport,
      transportOptions: [
        {
          id: `tr-${pType}-1`,
          type: pType === "B" ? "Train" : "Cab",
          providerName: pType === "B" ? "SBC Intercity Express Rail Link" : "Premium Ride Outstation AC",
          departureTime: "07:15 AM",
          arrivalTime: "09:40 AM",
          price: pType === "B" ? 120 : 1100,
          duration: "2h 25m",
          status: "Available",
        },
      ],
      hotelOptions: [
        {
          id: `hot-${pType}-1`,
          hotelName: selectedHotel.name,
          rating: selectedHotel.rating,
          pricePerNight: selectedHotel.price,
          amenities: selectedHotel.amenities,
          locationDescription: `Centrally situated in prime ${inputs.destination} locality`,
          distanceFromCenter: "1.2 km",
          status: "Available",
          lat: selectedHotel.lat,
          lon: selectedHotel.lon,
        },
      ],
      budgetOptimization: {
        appliedSavings: 0,
        remainingDifference: remainingBudget,
        suggestions: [],
      },
    });
  });

  return plans;
}
