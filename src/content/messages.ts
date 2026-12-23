import type { IssueCode } from "../../server/planning/validate";
import { msg } from "../i18n";

/** Words for the codes that the server sends. */

export const ISSUES: Record<IssueCode, string> = {
  CLOSED_THAT_DAY: msg("{place} is closed on this day of the week."),
  CLOSED_ON_ARRIVAL: msg("{place} is closed at this time. It is usually open {hours}."),
  CLOSES_DURING_VISIT: msg("{place} closes before this visit ends. It is usually open {hours}."),
  HOURS_NOT_KNOWN: msg("We do not know when {place} is open."),
  OVERLAP: msg("{place} starts before {other} ends."),
  NOT_ENOUGH_TRAVEL_TIME: msg("There is not enough time to reach {place}. The way there takes about {minutes} minutes."),
  BEFORE_ARRIVAL: msg("{place} is planned before you arrive."),
  AFTER_DEPARTURE: msg("{place} is planned after you leave."),
  TOO_LATE: msg("{place} is planned too late in the evening. Remove a stop from this day or shorten one."),
  WALK_TOO_LONG: msg("The walk to {place} is {meters} m. Your limit is {limit} m."),
  MANY_STEPS: msg("{place} has many steps."),
  STEPS_NOT_KNOWN: msg("We do not know if {place} has steps."),
  UNCHECKED_PLACE: msg("You added {place} yourself, so check its opening hours."),
  FAR_FROM_DESTINATION: msg("{place} is far from your destination."),
  OVER_BUDGET: msg("Even the lowest estimate is {amount} over your budget."),
  BUDGET_TIGHT: msg("If prices are at the higher end, you could go {amount} over your budget."),
  MUST_SEE_MISSING: msg("{place} is on your must-see list but not in the plan."),
  EMPTY_DAY: msg("Nothing is planned for this day."),
};

export const PROBLEMS: Record<string, string> = {
  BUDGET_TOO_LOW: msg("This trip will cost at least {lowest}. That is {short} more than your budget."),
  NO_TIME: msg("There is too little time between your arrival and departure to see anything."),
  MUST_SEE_UNKNOWN: msg("We do not have {place} on our list, so we cannot plan it for you. You can add it by hand."),
  UNKNOWN_DESTINATION: msg("We have no reliable places for {place} yet, so we cannot make a plan."),
  TRAVEL_TOO_LONG: msg("Getting there takes about {hours} hours each way by road or rail. This trip is too short for that."),
};
export const SUGGESTIONS: Record<string, string> = {
  SHORTEN: msg("Make it {days} days"),
  CHEAPER_STAY: msg("Stay in a dharamshala"),
  RAISE_BUDGET: msg("Raise the budget to {amount}"),
  ADD_DAY: msg("Make it {days} days"),
};

export const STAYS: Record<string, string> = {
  dharamshala: msg("Dharamshala or hostel"),
  budget: msg("Budget hotel"),
  homestay: msg("Homestay"),
  threeStar: msg("3-star hotel"),
  fourStar: msg("4-star hotel"),
  fiveStar: msg("5-star hotel"),
};
export const COSTS: Record<string, string> = {
  intercity: msg("Getting there and back"),
  local: msg("Local travel"),
  stay: msg("Stay"),
  food: msg("Food"),
  tickets: msg("Entry tickets"),
  shopping: msg("Shopping"),
  spare: msg("Spare money for surprises"),
};
export const BASES: Record<string, string> = { published: msg("Published price"), yours: msg("Your price"), estimate: msg("Estimate") };
export const PLANS: Record<string, { name: string; about: string }> = {
  A: { name: msg("Balanced"), about: msg("The best-known places and your interests") },
  B: { name: msg("Lowest cost"), about: msg("Free and cheap places") },
  C: { name: msg("Relaxed"), about: msg("Few stops and no hurry") },
  D: { name: msg("Most sights"), about: msg("As much as fits in the day") },
  E: { name: msg("Quieter places"), about: msg("Less crowded places") },
};
export const PACES = [["Relaxed", msg("Relaxed")], ["Moderate", msg("Normal")], ["Packed", msg("Busy")]] as const;
export const WAKE_TIMES = [["Early", msg("Early (about 7 AM)")], ["Standard", msg("Normal (about 8:30 AM)")], ["Late", msg("Late (about 10 AM)")]] as const;
export const DIETS = [["Any", msg("No food rules")], ["Vegetarian", msg("Vegetarian")], ["Vegan", msg("Vegan")], ["Jain", msg("Jain")], ["Halal", msg("Halal")]] as const;
export const INTERESTS = [
  ["Nature", msg("Nature")], ["Historical", msg("History")], ["Temples", msg("Places of worship")], ["Museums", msg("Museums")],
  ["Beaches", msg("Beaches")], ["Shopping", msg("Shopping")], ["Photography", msg("Photography")], ["Local life", msg("Local life")],
] as const;
export const EXPENSE_CATEGORIES = [
  ["Food", msg("Food")], ["Transport", msg("Transport")], ["Stay", msg("Stay")], ["Tickets", msg("Entry tickets")], ["Shopping", msg("Shopping")], ["Health", msg("Health")], ["Other", msg("Other")],
] as const;
export const MODES: Record<string, string> = { Walk: msg("Walk"), Auto: msg("Auto"), Metro: msg("Metro"), Cab: msg("Cab"), Train: msg("Train"), Bus: msg("Bus"), Flight: msg("Flight"), Car: msg("Car") };
export const HAZARDS: Record<string, string> = {
  storm: msg("Thunderstorms are forecast for {date}. {place} is outdoors."),
  rain: msg("Heavy rain is forecast for {date}. {place} is outdoors."),
  heat: msg("Extreme heat is forecast for {date}. {place} is outdoors."),
};
export const UNDO: Record<string, string> = {
  "Trip settings changed": msg("trip settings"), "New plans made": msg("new plans"), "Stop added": msg("added stop"), "Stop changed": msg("changed stop"), "Stop removed": msg("removed stop"),
  "Stop moved": msg("moved stop"), "Stop swapped": msg("swapped stop"), "Saving applied": msg("saving"), "Changed because of the weather": msg("weather change"),
  "Travel details changed": msg("travel details"), "Travel details removed": msg("travel details"), "Group wishes used": msg("group wishes"),
};
export const HOLIDAY_NAMES: Record<string, string> = Object.fromEntries(
  [msg("Republic Day"), msg("Id-ul-Fitr"), msg("Holi"), msg("Good Friday"), msg("Ram Navami"), msg("Mahavir Jayanti"), msg("Bakrid"), msg("Buddha Purnima"), msg("Muharram"), msg("Independence Day"), msg("Janmashtami"), msg("Gandhi Jayanti"), msg("Dussehra"), msg("Diwali"), msg("Guru Nanak Jayanti"), msg("Christmas")].map((name) => [name, name])
);
export const LIMITS = {
  noContact: msg("Travel Saathi does not contact the police or any emergency service for you."),
};
