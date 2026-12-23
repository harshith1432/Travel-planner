/**
 * The destinations with built-in places, for the screens. The names and aliases are the same as in
 * server/places/curated.ts (tests/photos.test.ts compares them). `sights` are two places
 * to name on a card.
 */
export const DESTINATIONS = [
  { key: "udaipur", name: "Udaipur", aliases: ["udaipur"], sights: ["City Palace", "Lake Pichola"] },
  { key: "varanasi", name: "Varanasi", aliases: ["varanasi", "banaras", "benares", "kashi"], sights: ["Dashashwamedh Ghat", "Sarnath"] },
  { key: "agra", name: "Agra", aliases: ["agra"], sights: ["Taj Mahal", "Fatehpur Sikri"] },
  { key: "jaipur", name: "Jaipur", aliases: ["jaipur"], sights: ["Amber Fort", "Hawa Mahal"] },
  { key: "goa", name: "Goa", aliases: ["goa", "panaji", "panjim"], sights: ["Palolem Beach", "Basilica of Bom Jesus"] },
  { key: "hampi", name: "Hampi", aliases: ["hampi", "hospet", "hosapete"], sights: ["Virupaksha Temple", "Vittala Temple"] },
  { key: "delhi", name: "Delhi", aliases: ["delhi", "new delhi"], sights: ["Red Fort", "Humayun's Tomb"] },
  { key: "amritsar", name: "Amritsar", aliases: ["amritsar"], sights: ["Golden Temple", "Jallianwala Bagh"] },
  { key: "kochi", name: "Kochi", aliases: ["kochi", "cochin", "ernakulam"], sights: ["Chinese Fishing Nets", "Mattancherry Palace"] },
  { key: "mysuru", name: "Mysuru", aliases: ["mysore", "mysuru"], sights: ["Mysore Palace", "Brindavan Gardens"] },
  { key: "haridwar", name: "Haridwar and Rishikesh", aliases: ["haridwar", "rishikesh", "hardwar"], sights: ["Har Ki Pauri", "Ram Jhula"] },
  { key: "bengaluru", name: "Bengaluru", aliases: ["bangalore", "bengaluru"], sights: ["Vidhana Soudha", "Bangalore Palace"] },
  { key: "coorg", name: "Coorg (Madikeri)", aliases: ["coorg", "madikeri", "kodagu"], sights: ["Abbey Falls", "Raja's Seat"] },
  { key: "puri", name: "Puri", aliases: ["puri", "konark", "jagannath puri"], sights: ["Jagannath Temple", "Konark Sun Temple"] },
  { key: "tirupati", name: "Tirupati", aliases: ["tirupati", "tirumala"], sights: ["Venkateswara Temple", "Chandragiri Fort"] },
] as const;

/** The built-in destination that someone's own words mean, such as "Bangalore, Karnataka". */
export function findDestination(text: string) {
  const words = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  return DESTINATIONS.find((d) => d.aliases.some((alias) => words.includes(` ${alias} `)));
}
