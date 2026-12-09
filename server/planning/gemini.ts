import { Type } from "@google/genai";
import { ai } from "../ai.js";
import type { GeneratedPlan, PlanningInputs } from "./types.js";

const activitySchema = {
  type: Type.OBJECT,
  required: ["id", "time", "activity", "location", "cost", "duration", "type"],
  properties: {
    id: { type: Type.STRING },
    time: { type: Type.STRING },
    activity: { type: Type.STRING },
    location: { type: Type.STRING },
    cost: { type: Type.NUMBER },
    duration: { type: Type.STRING },
    type: { type: Type.STRING },
    walkingDistanceMeters: { type: Type.NUMBER },
    expectedCrowd: { type: Type.STRING },
    weatherConstraint: { type: Type.STRING },
    bookingStatus: { type: Type.STRING },
    openingHours: { type: Type.STRING },
    lat: { type: Type.NUMBER },
    lon: { type: Type.NUMBER },
    transportFromPrevious: {
      type: Type.OBJECT,
      properties: {
        mode: { type: Type.STRING },
        distanceKm: { type: Type.NUMBER },
        estMinutes: { type: Type.NUMBER },
        estCost: { type: Type.NUMBER },
      },
    },
  },
};

const planSchema = {
  type: Type.OBJECT,
  required: [
    "tripId", "planType", "planName", "currentLocation", "destination", "totalBudget",
    "durationDays", "travelStyle", "estimatedTotalCost", "remainingBudget", "dayByDay",
    "walkingDistanceKm", "attractionsCount", "pros", "cons", "overallScore",
    "recommendedTransport", "transportOptions", "hotelOptions", "budgetOptimization",
  ],
  properties: {
    tripId: { type: Type.STRING },
    planType: { type: Type.STRING },
    planName: { type: Type.STRING },
    currentLocation: { type: Type.STRING },
    destination: { type: Type.STRING },
    totalBudget: { type: Type.NUMBER },
    durationDays: { type: Type.INTEGER },
    travelStyle: { type: Type.STRING },
    estimatedTotalCost: { type: Type.NUMBER },
    remainingBudget: { type: Type.NUMBER },
    walkingDistanceKm: { type: Type.NUMBER },
    attractionsCount: { type: Type.INTEGER },
    pros: { type: Type.ARRAY, items: { type: Type.STRING } },
    cons: { type: Type.ARRAY, items: { type: Type.STRING } },
    overallScore: { type: Type.INTEGER },
    recommendedTransport: { type: Type.STRING },
    dayByDay: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["dayNumber", "title", "date", "activities"],
        properties: {
          dayNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          date: { type: Type.STRING },
          activities: { type: Type.ARRAY, items: activitySchema },
        },
      },
    },
    transportOptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["id", "type", "providerName", "departureTime", "arrivalTime", "price", "duration", "status"],
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING },
          providerName: { type: Type.STRING },
          departureTime: { type: Type.STRING },
          arrivalTime: { type: Type.STRING },
          price: { type: Type.NUMBER },
          duration: { type: Type.STRING },
          status: { type: Type.STRING },
        },
      },
    },
    hotelOptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["id", "hotelName", "rating", "pricePerNight", "amenities", "locationDescription", "distanceFromCenter", "status"],
        properties: {
          id: { type: Type.STRING },
          hotelName: { type: Type.STRING },
          rating: { type: Type.NUMBER },
          pricePerNight: { type: Type.NUMBER },
          amenities: { type: Type.ARRAY, items: { type: Type.STRING } },
          locationDescription: { type: Type.STRING },
          distanceFromCenter: { type: Type.STRING },
          status: { type: Type.STRING },
        },
      },
    },
    budgetOptimization: {
      type: Type.OBJECT,
      required: ["appliedSavings", "remainingDifference", "suggestions"],
      properties: {
        appliedSavings: { type: Type.NUMBER },
        remainingDifference: { type: Type.NUMBER },
        suggestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ["originalCost", "optimizedCost", "itemCategory", "suggestionText", "alternativeItemName", "isApplied"],
            properties: {
              originalCost: { type: Type.NUMBER },
              optimizedCost: { type: Type.NUMBER },
              itemCategory: { type: Type.STRING },
              suggestionText: { type: Type.STRING },
              alternativeItemName: { type: Type.STRING },
              isApplied: { type: Type.BOOLEAN },
            },
          },
        },
      },
    },
  },
};

export async function generatePlansWithGemini(inputs: PlanningInputs): Promise<GeneratedPlan[] | null> {
  if (!ai) return null;

  const prompt = `You are the Travel Agent Orchestrator for "Travel Saathi AI". Generate 5 distinct, highly-optimized travel itineraries (Plan A, B, C, D, E) matching these preferences:
- Origin: "${inputs.currentLocation}"
- Destination: "${inputs.destination}"
- Total budget limit: ₹${inputs.budget} (INR)
- Duration: ${inputs.durationDays} days
- Travelers count: ${inputs.travelersCount}
- Travel style: ${inputs.travelStyle}
- Pace: ${inputs.pace} (Relaxed ~3-4 activities/day, Moderate ~5-6, Packed ~7-8)
- Wake-up preference: ${inputs.wakeTimePreference}
- Arrival time: ${inputs.arrivalTime || "not specified"}; Departure time: ${inputs.departureTime || "not specified"}
- Mobility constraint: ${inputs.mobilityConstraint}
- Must-see places: ${inputs.mustSee.length ? inputs.mustSee.join(", ") : "none specified"}
- Solo/women-safety mode: ${inputs.safetyFlag ? "ON — avoid late-night walking, prefer verified cabs after dark, hard-stop activities by 21:30" : "off"}
- Indoor/outdoor tolerance: ${inputs.indoorOutdoorTolerance}
- Interests: ${inputs.interests.length ? inputs.interests.join(", ") : "Sightseeing, Food"}
- Food Preference: ${inputs.foodPreference}
- Transport Preference: ${inputs.transportPreference.length ? inputs.transportPreference.join(", ") : "Public transport"}

Generate 5 distinct plans with these exact conditions:
1. PLAN A (Maximum Attractions): Packs the daily schedule with the maximum number of sightseeing locations, museums, parks, and landmarks.
2. PLAN B (Least Cost): Minimizes cost aggressively. Includes free attractions, walking routes, budget hostels, and public transit.
3. PLAN C (Relaxed Trip): Comfortable pacing, mid-range/premium hotels, private transport/cabs, spacious schedules.
4. PLAN D (Food Lover): Centered around iconic culinary spots paired with nearby sights.
5. PLAN E (Photography Special): High photography-score scenic views timed for early morning or sunset light.

For every activity: anchor fixed-opening-hours items first and fill the rest around them; sequence stops to minimize backtracking within a geographic cluster for the day; place breakfast 08:00-09:30, lunch 13:00-14:30, dinner 19:30-21:00 at whichever clustered stop is nearest; include a realistic "openingHours" string ("HH:MM-HH:MM") for every sightseeing/shopping stop and never schedule it outside that window; include a "transportFromPrevious" object on every activity with a plausible mode ("Walk" under 1.2km, "Auto"/"Metro" 1.2-8km, "Cab" beyond that or after dark in safety mode), distanceKm, estMinutes (with ~15-20% buffer built in), and estCost; keep each day's total scheduled time within ~10-11 hours; make the first and last day lighter (about 40% of normal activity count) if arrival/departure times cut into the day; include real-world "lat" and "lon" (decimal degrees) for every activity's actual location, used to plot the route and build real map/booking links — these must be genuine coordinates for the named place, not placeholders.

Ensure all Indian local prices are realistic (street food ₹80-150, premium meals ₹400-800, budget hostels ₹450-800/night) so the TOTAL estimatedTotalCost fits within the ₹${inputs.budget} budget.

Return a JSON object with a "plans" array of exactly 5 plan objects.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["plans"],
          properties: { plans: { type: Type.ARRAY, items: planSchema } },
        },
      },
    });

    if (!response.text) return null;
    const parsed = JSON.parse(response.text.trim());
    if (parsed.plans && Array.isArray(parsed.plans) && parsed.plans.length === 5) {
      return parsed.plans as GeneratedPlan[];
    }
    return null;
  } catch (err) {
    console.error("[Travel Saathi AI] Gemini multi-plan generation failed:", err);
    return null;
  }
}
