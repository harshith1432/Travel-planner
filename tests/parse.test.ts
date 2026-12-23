import { describe, expect, it } from "vitest";
import { cleanParsed, parseByRules } from "../server/planning/parse.js";

const TODAY = "2027-01-06"; // a Wednesday

describe("reading a request without AI", () => {
  it.each([
    ["3 din ka Goa trip, budget 15 hazaar", { durationDays: 3, destination: "Goa", budget: 15000 }],
    ["Weekend trip to Coorg under ₹3000, love nature and waterfalls", { durationDays: 2, destination: "Coorg", budget: 3000, interests: ["Nature"] }],
    ["Delhi se Agra 2 din, 4 log, veg khana", { currentLocation: "Delhi", destination: "Agra", durationDays: 2, travelersCount: 4, diet: "Vegetarian" }],
    ["I want to go from Mumbai to Jaipur for 4 days with my wife, budget is 40,000", { currentLocation: "Mumbai", destination: "Jaipur", durationDays: 4, travelersCount: 2, budget: 40000 }],
    ["mandir darshan Varanasi teen din aaram se", { destination: "Varanasi", durationDays: 3, pace: "Relaxed", interests: ["Temples"] }],
    ["तीन दिन गोवा बजट 20000", { durationDays: 3, destination: "Goa", budget: 20000 }],
    ["दिल्ली से आगरा 2 दिन 4 लोग", { currentLocation: "Delhi", destination: "Agra", durationDays: 2, travelersCount: 4 }],
    ["5 nights Udaipur luxury 1.5 lakh", { durationDays: 6, destination: "Udaipur", travelStyle: "Luxury", budget: 150000 }],
    ["solo trip to Hampi next weekend, non veg ok", { travelersCount: 1, destination: "Hampi", durationDays: 2, startDate: "2027-01-16" }],
    ["trip to New Delhi for 2 people, wheelchair", { destination: "New Delhi", travelersCount: 2, avoidStairs: true }],
    ["Bangalore to Mysore 1 day 2k", { destination: "Mysore", durationDays: 1, budget: 2000 }],
  ])("%s", (text, expected) => {
    expect(parseByRules(text, TODAY)).toMatchObject(expected);
  });

  it("does not take a non-vegetarian for a vegetarian", () => {
    expect(parseByRules("non veg food in Goa", TODAY).diet).toBeUndefined();
    expect(parseByRules("non-veg food in Goa", TODAY).diet).toBeUndefined();
  });
});

describe("cleaning parsed values", () => {
  it("drops wrong types, unknown options and past dates", () => {
    expect(cleanParsed({ destination: " Goa ", budget: "lots", durationDays: 900, pace: "Hyper", startDate: "2020-01-01", interests: [1, "Nature", ""] }, TODAY)).toEqual({ destination: "Goa", interests: ["Nature"] });
    expect(cleanParsed(null, TODAY)).toEqual({});
  });
});
