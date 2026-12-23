import type { DestinationData, FactStatus, PlaceCategory, PlaceRecord } from "./types.js";

/**
 * Built-in places for popular destinations. Positions, hours and most fees come from general
 * knowledge, so they are labelled "typical" and the app asks travellers to check them. Only
 * facts with a link below are "published". Run `npm run places:verify` to compare positions
 * with Wikidata.
 */

// Online price for Indian adults at monuments run by the Archaeological Survey of India.
const ASI_FEE_URL = "https://www.easemytrip.com/monuments/";
const ASI_A = { fee: 35, url: ASI_FEE_URL };
const ASI_B = { fee: 20, url: ASI_FEE_URL };
// Agra monuments charge more than the national rate; this is the official price list.
const agra = (fee: number) => ({ fee, url: "https://tajmahal.gov.in/ticketing.aspx" });

type Fee = number | null | { fee: number; url: string };

function place(
  id: string,
  name: string,
  lat: number,
  lon: number,
  category: PlaceCategory,
  hours: string | null,
  fee: Fee,
  visitMinutes: number,
  popularity: number,
  extra: { indoor?: boolean; closed?: number[]; steps?: boolean } = {}
): PlaceRecord {
  const published = fee !== null && typeof fee === "object" ? fee : null;
  const feeStatus: FactStatus | null = fee === null ? null : published ? "published" : "typical";
  return {
    id,
    name,
    lat,
    lon,
    category,
    indoor: extra.indoor ?? false,
    openingHours: hours,
    hoursStatus: hours ? "typical" : null,
    closedDays: extra.closed ?? [],
    fee: published ? published.fee : (fee as number | null),
    feeStatus,
    feeUrl: published?.url,
    visitMinutes,
    popularity,
    manySteps: extra.steps ?? null,
    source: "Travel Saathi list",
    checkedAt: null,
  };
}

const MON = 1;
const FRI = 5;
const OPEN_ALL_DAY = "05:00-22:00";

export const CURATED_DESTINATIONS: (DestinationData & { aliases: string[] })[] = [
  {
    key: "bengaluru", name: "Bengaluru", aliases: ["bangalore", "bengaluru"], lat: 12.9756, lon: 77.6068, source: "Travel Saathi list",
    places: [
      place("blr-lalbagh", "Lalbagh Botanical Garden", 12.9507, 77.5848, "Nature", "06:00-19:00", 30, 120, 90),
      place("blr-cubbon", "Cubbon Park", 12.9763, 77.5929, "Nature", "06:00-18:00", 0, 75, 85),
      place("blr-palace", "Bangalore Palace", 12.9988, 77.5921, "Historical", "10:00-17:30", 240, 90, 82),
      place("blr-tipu", "Tipu Sultan's Summer Palace", 12.9593, 77.5736, "Historical", "08:30-17:30", ASI_B, 60, 65),
      place("blr-vidhana", "Vidhana Soudha (outside view)", 12.9796, 77.5907, "Historical", "07:00-21:00", 0, 30, 80),
      place("blr-commercial", "Commercial Street", 12.9822, 77.6083, "Shopping", "10:30-20:30", 0, 90, 80),
      place("blr-vitm", "Visvesvaraya Industrial and Technological Museum", 12.9752, 77.5963, "Museums", "09:30-18:00", 95, 120, 75, { indoor: true }),
      place("blr-ngma", "National Gallery of Modern Art, Bengaluru", 12.9896, 77.5881, "Museums", "11:00-18:00", 20, 90, 45, { indoor: true, closed: [MON] }),
      place("blr-bull", "Bull Temple", 12.9422, 77.5682, "Temples", "06:00-20:00", 0, 40, 60),
      place("blr-iskcon", "ISKCON Temple Bengaluru", 13.0098, 77.5511, "Temples", "16:15-20:30", 0, 75, 78, { steps: true }),
      place("blr-ulsoor", "Ulsoor Lake", 12.9830, 77.6197, "Nature", "06:00-19:30", 0, 45, 40),
    ],
  },
  {
    key: "mysuru", name: "Mysuru", aliases: ["mysore", "mysuru"], lat: 12.3052, lon: 76.6552, source: "Travel Saathi list",
    places: [
      place("mys-palace", "Mysore Palace", 12.3052, 76.6552, "Historical", "10:00-17:30", 120, 120, 98),
      place("mys-chamundi", "Chamundeshwari Temple", 12.2725, 76.6707, "Temples", "07:30-14:00", 0, 75, 90),
      place("mys-brindavan", "Brindavan Gardens", 12.4245, 76.5722, "Nature", "06:30-20:00", 100, 120, 85),
      place("mys-zoo", "Mysore Zoo", 12.3024, 76.6640, "Nature", "08:30-17:30", 100, 150, 90, { closed: [2] }),
      place("mys-cathedral", "St. Philomena's Cathedral", 12.3210, 76.6583, "Historical", "08:00-18:00", 0, 45, 72, { indoor: true }),
      place("mys-market", "Devaraja Market", 12.3112, 76.6526, "Shopping", "07:00-20:00", 0, 60, 70),
      place("mys-jaganmohan", "Jaganmohan Palace", 12.3069, 76.6498, "Museums", "08:30-17:00", 100, 75, 55, { indoor: true }),
      place("mys-railmuseum", "Rail Museum, Mysuru", 12.3166, 76.6437, "Museums", "10:00-17:30", 50, 60, 50, { closed: [2] }),
      place("mys-karanji", "Karanji Lake", 12.3027, 76.6737, "Nature", "08:30-17:30", 50, 60, 45, { closed: [2] }),
    ],
  },
  {
    key: "coorg", name: "Coorg (Madikeri)", aliases: ["coorg", "madikeri", "kodagu"], lat: 12.4244, lon: 75.7382, source: "Travel Saathi list",
    places: [
      place("crg-abbey", "Abbey Falls", 12.4551, 75.7196, "Nature", "09:00-17:00", 15, 75, 90, { steps: true }),
      place("crg-rajaseat", "Raja's Seat", 12.4142, 75.7363, "Viewpoint", "06:00-19:30", 20, 60, 88),
      place("crg-dubare", "Dubare Elephant Camp", 12.3703, 75.9056, "Nature", "09:00-16:30", null, 120, 82),
      place("crg-namdroling", "Namdroling Monastery", 12.4304, 75.9671, "Temples", "09:00-18:00", 0, 75, 86, { indoor: true }),
      place("crg-talakaveri", "Talakaveri", 12.3857, 75.4922, "Temples", "06:00-18:00", 0, 75, 72, { steps: true }),
      place("crg-fort", "Madikeri Fort", 12.4212, 75.7404, "Historical", "10:00-17:30", 0, 50, 55, { closed: [MON] }),
      place("crg-omkareshwara", "Omkareshwara Temple, Madikeri", 12.4230, 75.7365, "Temples", "06:30-20:00", 0, 40, 55),
      place("crg-nisargadhama", "Cauvery Nisargadhama", 12.4447, 75.9405, "Nature", "09:00-17:30", 60, 75, 65),
    ],
  },
  {
    key: "goa", name: "Goa", aliases: ["goa", "panaji", "panjim"], lat: 15.4989, lon: 73.8278, source: "Travel Saathi list",
    places: [
      place("goa-bomjesus", "Basilica of Bom Jesus", 15.5009, 73.9116, "Historical", "09:00-18:30", 0, 45, 92, { indoor: true }),
      place("goa-secathedral", "Se Cathedral", 15.5037, 73.9122, "Historical", "07:30-18:00", 0, 40, 78, { indoor: true }),
      place("goa-aguada", "Fort Aguada", 15.4925, 73.7737, "Historical", "09:30-18:00", null, 75, 88),
      place("goa-chapora", "Chapora Fort", 15.6060, 73.7364, "Viewpoint", "09:30-17:30", 0, 60, 80, { steps: true }),
      place("goa-calangute", "Calangute Beach", 15.5439, 73.7553, "Beach", OPEN_ALL_DAY, 0, 120, 92),
      place("goa-palolem", "Palolem Beach", 15.0100, 74.0232, "Beach", OPEN_ALL_DAY, 0, 150, 82),
      place("goa-fontainhas", "Fontainhas", 15.4960, 73.8321, "Historical", OPEN_ALL_DAY, 0, 75, 74),
      place("goa-mangeshi", "Mangeshi Temple", 15.4453, 73.9681, "Temples", "06:00-22:00", 0, 45, 66),
      place("goa-reismagos", "Reis Magos Fort", 15.4967, 73.8093, "Historical", "09:30-17:30", 50, 60, 52, { closed: [MON], steps: true }),
      place("goa-divar", "Divar Island", 15.5253, 73.9003, "Nature", "07:00-19:00", 0, 120, 35),
      place("goa-colva", "Colva Beach", 15.2766, 73.9114, "Beach", OPEN_ALL_DAY, 0, 90, 70),
    ],
  },
  {
    key: "jaipur", name: "Jaipur", aliases: ["jaipur"], lat: 26.9239, lon: 75.8267, source: "Travel Saathi list",
    places: [
      place("jai-amber", "Amber Fort", 26.9855, 75.8513, "Historical", "08:00-17:30", 100, 150, 97, { steps: true }),
      place("jai-hawamahal", "Hawa Mahal", 26.9239, 75.8267, "Historical", "09:00-16:30", 50, 60, 95, { steps: true }),
      place("jai-citypalace", "City Palace, Jaipur", 26.9258, 75.8237, "Historical", "09:30-17:00", 300, 90, 90),
      place("jai-jantar", "Jantar Mantar, Jaipur", 26.9248, 75.8246, "Historical", "09:00-16:30", 50, 60, 85),
      place("jai-nahargarh", "Nahargarh Fort", 26.9373, 75.8155, "Viewpoint", "10:00-17:30", 50, 90, 82, { steps: true }),
      place("jai-jaigarh", "Jaigarh Fort", 26.9851, 75.8456, "Historical", "09:00-16:30", 150, 75, 65),
      place("jai-alberthall", "Albert Hall Museum", 26.9118, 75.8195, "Museums", "09:00-17:00", 40, 75, 75, { indoor: true }),
      place("jai-birla", "Birla Mandir, Jaipur", 26.8922, 75.8155, "Temples", "06:00-12:00", 0, 45, 68),
      place("jai-bapu", "Bapu Bazaar", 26.9154, 75.8226, "Shopping", "11:00-20:00", 0, 75, 72, { closed: [0] }),
      place("jai-galta", "Galtaji", 26.9168, 75.8576, "Temples", "05:00-20:30", 0, 60, 48, { steps: true }),
      place("jai-panna", "Panna Meena ka Kund", 26.9889, 75.8517, "Historical", "07:00-18:00", 0, 30, 42),
    ],
  },
  {
    key: "agra", name: "Agra", aliases: ["agra"], lat: 27.1767, lon: 78.0081, source: "Travel Saathi list",
    places: [
      place("agr-taj", "Taj Mahal", 27.1751, 78.0421, "Historical", "06:00-18:30", agra(50), 150, 100, { closed: [FRI] }),
      place("agr-fort", "Agra Fort", 27.1795, 78.0211, "Historical", "06:00-18:00", agra(50), 100, 92),
      place("agr-itimad", "Tomb of I'timad-ud-Daulah", 27.1929, 78.0310, "Historical", "06:00-18:00", agra(30), 60, 62),
      place("agr-mehtab", "Mehtab Bagh", 27.1800, 78.0422, "Viewpoint", "06:00-18:00", agra(25), 60, 66),
      place("agr-akbar", "Akbar's Tomb, Sikandra", 27.2205, 77.9505, "Historical", "06:00-18:00", agra(30), 70, 55),
      place("agr-sikri", "Fatehpur Sikri", 27.0945, 77.6679, "Historical", "06:00-18:00", agra(50), 150, 84, { steps: true }),
      place("agr-sadar", "Sadar Bazaar, Agra", 27.1590, 78.0130, "Shopping", "11:00-21:00", 0, 60, 55),
    ],
  },
  {
    key: "delhi", name: "Delhi", aliases: ["delhi", "new delhi"], lat: 28.6139, lon: 77.2090, source: "Travel Saathi list",
    places: [
      place("del-redfort", "Red Fort", 28.6562, 77.2410, "Historical", "06:00-21:00", ASI_A, 100, 92),
      place("del-qutub", "Qutub Minar", 28.5245, 77.1855, "Historical", "07:00-19:00", ASI_A, 75, 90),
      place("del-humayun", "Humayun's Tomb", 28.5933, 77.2507, "Historical", "06:00-18:00", ASI_A, 80, 84),
      place("del-indiagate", "India Gate", 28.6129, 77.2295, "Historical", OPEN_ALL_DAY, 0, 45, 95),
      place("del-lotus", "Lotus Temple", 28.5535, 77.2588, "Temples", "08:30-17:00", 0, 60, 88, { closed: [MON] }),
      place("del-akshardham", "Swaminarayan Akshardham", 28.6127, 77.2773, "Temples", "10:00-18:30", 0, 150, 90, { closed: [MON] }),
      place("del-jama", "Jama Masjid, Delhi", 28.6507, 77.2334, "Temples", "07:00-18:30", 0, 45, 80, { steps: true }),
      place("del-national", "National Museum, New Delhi", 28.6118, 77.2193, "Museums", "10:00-18:00", 20, 120, 65, { indoor: true, closed: [MON] }),
      place("del-chandni", "Chandni Chowk", 28.6506, 77.2303, "Shopping", "11:00-20:00", 0, 90, 88, { closed: [0] }),
      place("del-lodhi", "Lodhi Garden", 28.5931, 77.2197, "Nature", "06:00-19:30", 0, 60, 66),
      place("del-safdarjung", "Safdarjung's Tomb", 28.5893, 77.2106, "Historical", "07:00-18:00", ASI_B, 50, 48),
      place("del-banglasahib", "Gurudwara Bangla Sahib", 28.6264, 77.2091, "Temples", OPEN_ALL_DAY, 0, 60, 82),
    ],
  },
  {
    key: "varanasi", name: "Varanasi", aliases: ["varanasi", "banaras", "benares", "kashi"], lat: 25.3109, lon: 83.0107, source: "Travel Saathi list",
    places: [
      place("var-kashi", "Kashi Vishwanath Temple", 25.3109, 83.0107, "Temples", "04:00-22:30", 0, 90, 98),
      place("var-dashashwamedh", "Dashashwamedh Ghat", 25.3071, 83.0104, "Temples", OPEN_ALL_DAY, 0, 75, 96, { steps: true }),
      place("var-assi", "Assi Ghat", 25.2891, 83.0066, "Temples", OPEN_ALL_DAY, 0, 60, 84, { steps: true }),
      place("var-sarnath", "Dhamek Stupa, Sarnath", 25.3809, 83.0245, "Historical", "06:00-18:00", ASI_A, 75, 86),
      place("var-sarnathmuseum", "Sarnath Museum", 25.3763, 83.0227, "Museums", "09:00-17:00", 5, 60, 62, { indoor: true, closed: [FRI] }),
      place("var-ramnagar", "Ramnagar Fort", 25.2692, 83.0243, "Historical", "10:00-17:00", 50, 75, 58),
      place("var-bhu", "Shri Vishwanath Temple, BHU", 25.2655, 82.9883, "Temples", "04:00-12:00", 0, 50, 66),
      place("var-sankatmochan", "Sankat Mochan Hanuman Temple", 25.2821, 82.9990, "Temples", "05:00-22:00", 0, 45, 78),
      place("var-bharatmata", "Bharat Mata Mandir", 25.3172, 82.9893, "Temples", "09:30-20:00", 0, 30, 40, { indoor: true }),
    ],
  },
  {
    key: "udaipur", name: "Udaipur", aliases: ["udaipur"], lat: 24.5764, lon: 73.6835, source: "Travel Saathi list",
    places: [
      place("uda-citypalace", "City Palace, Udaipur", 24.5764, 73.6835, "Historical", "09:30-17:30", 400, 120, 95, { steps: true }),
      place("uda-pichola", "Lake Pichola", 24.5720, 73.6790, "Nature", "09:00-18:00", 0, 75, 92),
      place("uda-jagdish", "Jagdish Temple", 24.5797, 73.6838, "Temples", "05:00-22:00", 0, 40, 76, { steps: true }),
      place("uda-saheliyon", "Saheliyon-ki-Bari", 24.6035, 73.6863, "Nature", "09:00-19:00", 20, 50, 72),
      place("uda-bagore", "Bagore-ki-Haveli", 24.5799, 73.6821, "Museums", "10:00-17:30", 60, 60, 74, { indoor: true }),
      place("uda-fatehsagar", "Fateh Sagar Lake", 24.6010, 73.6750, "Nature", "08:00-18:30", 0, 60, 80),
      place("uda-sajjangarh", "Sajjangarh (Monsoon Palace)", 24.5938, 73.6392, "Viewpoint", "09:00-18:00", 110, 75, 74),
      place("uda-shilpgram", "Shilpgram", 24.6124, 73.6470, "Leisure", "11:00-19:00", 50, 75, 50),
    ],
  },
  {
    key: "hampi", name: "Hampi", aliases: ["hampi", "hospet", "hosapete"], lat: 15.3350, lon: 76.4600, source: "Travel Saathi list",
    places: [
      place("ham-virupaksha", "Virupaksha Temple", 15.3350, 76.4586, "Temples", "06:00-18:00", 0, 60, 92),
      place("ham-vittala", "Vittala Temple", 15.3424, 76.4753, "Historical", "08:30-17:00", ASI_A, 90, 95),
      place("ham-lotus", "Lotus Mahal", 15.3203, 76.4707, "Historical", "08:30-17:30", ASI_A, 45, 80),
      place("ham-elephant", "Elephant Stables, Hampi", 15.3211, 76.4725, "Historical", "08:30-17:30", 0, 30, 76),
      place("ham-hemakuta", "Hemakuta Hill", 15.3331, 76.4577, "Viewpoint", "06:00-18:30", 0, 60, 78, { steps: true }),
      place("ham-matanga", "Matanga Hill", 15.3337, 76.4676, "Viewpoint", "06:00-18:00", 0, 90, 70, { steps: true }),
      place("ham-hazara", "Hazara Rama Temple", 15.3183, 76.4686, "Historical", "06:00-18:00", 0, 40, 62),
      place("ham-queensbath", "Queen's Bath, Hampi", 15.3120, 76.4716, "Historical", "08:30-17:30", 0, 25, 55),
      place("ham-museum", "Archaeological Museum, Kamalapur", 15.3075, 76.4748, "Museums", "10:00-17:00", 5, 50, 45, { indoor: true, closed: [FRI] }),
    ],
  },
  {
    key: "kochi", name: "Kochi", aliases: ["kochi", "cochin", "ernakulam"], lat: 9.9667, lon: 76.2422, source: "Travel Saathi list",
    places: [
      place("koc-nets", "Chinese Fishing Nets, Fort Kochi", 9.9683, 76.2402, "Historical", OPEN_ALL_DAY, 0, 40, 90),
      place("koc-dutchpalace", "Mattancherry Palace", 9.9583, 76.2594, "Museums", "10:00-17:00", 5, 60, 78, { indoor: true, closed: [FRI] }),
      place("koc-synagogue", "Paradesi Synagogue", 9.9575, 76.2595, "Historical", "10:00-17:00", 10, 40, 76, { indoor: true, closed: [FRI, 6] }),
      place("koc-francis", "St. Francis Church, Kochi", 9.9660, 76.2413, "Historical", "09:00-17:00", 0, 30, 68, { indoor: true }),
      place("koc-santacruz", "Santa Cruz Cathedral Basilica", 9.9645, 76.2432, "Historical", "09:00-17:30", 0, 30, 62, { indoor: true }),
      place("koc-hillpalace", "Hill Palace, Tripunithura", 9.9526, 76.3639, "Museums", "09:00-16:30", 30, 100, 64, { indoor: true, closed: [MON] }),
      place("koc-marine", "Marine Drive, Kochi", 9.9816, 76.2757, "Leisure", OPEN_ALL_DAY, 0, 45, 76),
      place("koc-cherai", "Cherai Beach", 10.1416, 76.1783, "Beach", OPEN_ALL_DAY, 0, 120, 70),
    ],
  },
  {
    key: "puri", name: "Puri", aliases: ["puri", "konark", "jagannath puri"], lat: 19.8049, lon: 85.8180, source: "Travel Saathi list",
    places: [
      place("pur-jagannath", "Jagannath Temple, Puri", 19.8049, 85.8180, "Temples", "05:30-22:00", 0, 120, 98, { steps: true }),
      place("pur-beach", "Puri Beach", 19.7945, 85.8250, "Beach", OPEN_ALL_DAY, 0, 90, 88),
      place("pur-konark", "Konark Sun Temple", 19.8876, 86.0945, "Historical", "06:00-20:00", ASI_A, 100, 95),
      place("pur-konarkmuseum", "Archaeological Museum, Konark", 19.8903, 86.0962, "Museums", "10:00-17:00", 10, 45, 45, { indoor: true, closed: [FRI] }),
      place("pur-chandrabhaga", "Chandrabhaga Beach", 19.8663, 86.1137, "Beach", OPEN_ALL_DAY, 0, 60, 66),
      place("pur-gundicha", "Gundicha Temple", 19.8169, 85.8392, "Temples", "06:00-20:00", 5, 45, 62),
      place("pur-raghurajpur", "Raghurajpur Heritage Village", 19.8867, 85.8269, "Leisure", "08:00-18:00", 0, 75, 44),
    ],
  },
  {
    key: "tirupati", name: "Tirupati", aliases: ["tirupati", "tirumala"], lat: 13.6288, lon: 79.4192, source: "Travel Saathi list",
    places: [
      place("tir-venkateswara", "Venkateswara Temple, Tirumala", 13.6833, 79.3472, "Temples", "03:00-23:59", 0, 240, 100),
      place("tir-padmavathi", "Padmavathi Temple, Tiruchanur", 13.6083, 79.4500, "Temples", "05:00-21:00", 0, 75, 88),
      place("tir-govindaraja", "Govindaraja Temple", 13.6295, 79.4171, "Temples", "05:00-21:00", 0, 60, 78),
      place("tir-kapila", "Kapila Theertham", 13.6530, 79.4210, "Temples", "05:00-21:00", 0, 45, 70),
      place("tir-silathoranam", "Silathoranam", 13.6860, 79.3410, "Nature", "06:00-18:00", 0, 40, 56),
      place("tir-chandragiri", "Chandragiri Fort", 13.5830, 79.3170, "Historical", "09:00-17:00", ASI_B, 75, 52, { closed: [FRI] }),
    ],
  },
  {
    key: "amritsar", name: "Amritsar", aliases: ["amritsar"], lat: 31.6200, lon: 74.8765, source: "Travel Saathi list",
    places: [
      place("amr-golden", "Golden Temple", 31.6200, 74.8765, "Temples", OPEN_ALL_DAY, 0, 120, 100),
      place("amr-jallianwala", "Jallianwala Bagh", 31.6206, 74.8801, "Historical", "06:30-19:30", 0, 50, 92),
      place("amr-partition", "Partition Museum", 31.6256, 74.8785, "Museums", "10:00-18:00", 10, 90, 76, { indoor: true, closed: [MON] }),
      place("amr-gobindgarh", "Gobindgarh Fort", 31.6275, 74.8606, "Historical", "10:00-22:00", null, 90, 72),
      place("amr-durgiana", "Durgiana Temple", 31.6262, 74.8675, "Temples", "06:00-22:00", 0, 45, 66),
      place("amr-wagah", "Attari-Wagah Border ceremony", 31.6047, 74.5736, "Leisure", "15:00-18:30", 0, 120, 94, { steps: true }),
      place("amr-hallbazaar", "Hall Bazaar", 31.6298, 74.8750, "Shopping", "10:00-20:30", 0, 60, 60),
    ],
  },
  {
    key: "haridwar", name: "Haridwar and Rishikesh", aliases: ["haridwar", "rishikesh", "hardwar"], lat: 30.0000, lon: 78.2100, source: "Travel Saathi list",
    places: [
      place("har-harkipauri", "Har Ki Pauri", 29.9565, 78.1713, "Temples", OPEN_ALL_DAY, 0, 90, 97, { steps: true }),
      place("har-mansa", "Mansa Devi Temple, Haridwar", 29.9577, 78.1645, "Temples", "05:00-21:00", 0, 75, 86, { steps: true }),
      place("har-chandi", "Chandi Devi Temple, Haridwar", 29.9343, 78.1800, "Temples", "06:00-20:00", 0, 90, 74, { steps: true }),
      place("har-lakshman", "Lakshman Jhula", 30.1262, 78.3302, "Viewpoint", OPEN_ALL_DAY, 0, 45, 86),
      place("har-ramjhula", "Ram Jhula", 30.1232, 78.3147, "Viewpoint", OPEN_ALL_DAY, 0, 40, 82),
      place("har-triveni", "Triveni Ghat", 30.1036, 78.2986, "Temples", OPEN_ALL_DAY, 0, 60, 84),
      place("har-beatles", "Beatles Ashram", 30.1120, 78.3110, "Historical", "09:00-16:00", 150, 90, 66),
      place("har-parmarth", "Parmarth Niketan", 30.1185, 78.3135, "Temples", "06:00-20:00", 0, 60, 78),
    ],
  },
];

/** City centres used to estimate how far people travel. Approximate on purpose. */
export const CITY_POSITIONS: Record<string, [number, number]> = {
  ahmedabad: [23.02, 72.57], ajmer: [26.45, 74.64], aurangabad: [19.88, 75.34], ayodhya: [26.79, 82.2], bhopal: [23.26, 77.41],
  bhubaneswar: [20.3, 85.82], chandigarh: [30.73, 76.78], chennai: [13.08, 80.27], coimbatore: [11.02, 76.96], darjeeling: [27.04, 88.26],
  dehradun: [30.32, 78.03], gangtok: [27.33, 88.61], gaya: [24.8, 85.0], guwahati: [26.14, 91.74], gwalior: [26.22, 78.18],
  hubballi: [15.36, 75.12], hubli: [15.36, 75.12], hyderabad: [17.39, 78.49], indore: [22.72, 75.86], jabalpur: [23.18, 79.99], jaisalmer: [26.92, 70.91],
  jammu: [32.73, 74.86], jodhpur: [26.24, 73.02], kanpur: [26.45, 80.33], kanyakumari: [8.09, 77.54], katra: [32.99, 74.93],
  kolkata: [22.57, 88.36], kozhikode: [11.26, 75.78], leh: [34.15, 77.58], lucknow: [26.85, 80.95], ludhiana: [30.9, 75.86],
  madurai: [9.93, 78.12], manali: [32.24, 77.19], mangalore: [12.91, 74.86], mangaluru: [12.91, 74.86], mathura: [27.49, 77.67], mumbai: [19.08, 72.88],
  munnar: [10.09, 77.06], nagpur: [21.15, 79.09], nainital: [29.38, 79.46], nashik: [20.0, 73.79], ooty: [11.41, 76.7], patna: [25.59, 85.14],
  prayagraj: [25.44, 81.85], puducherry: [11.94, 79.83], pondicherry: [11.94, 79.83], pune: [18.52, 73.86], pushkar: [26.49, 74.55], raipur: [21.25, 81.63],
  rajkot: [22.3, 70.8], rameswaram: [9.29, 79.31], ranchi: [23.34, 85.31], shillong: [25.58, 91.89], shimla: [31.1, 77.17], shirdi: [19.77, 74.48],
  srinagar: [34.08, 74.8], surat: [21.17, 72.83], thanjavur: [10.79, 79.14], thiruvananthapuram: [8.52, 76.94], trivandrum: [8.52, 76.94], ujjain: [23.18, 75.78],
  vadodara: [22.31, 73.18], vijayawada: [16.51, 80.65], visakhapatnam: [17.69, 83.22],
};
