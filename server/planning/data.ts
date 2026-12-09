export interface AttractionRecord {
  id: string;
  name: string;
  category: string;
  cost: number;
  duration: string;
  walkingMeters: number;
  rating: number;
  popularity: number;
  photoScore: number;
  lat: number;
  lon: number;
  tags: string[];
  openingHours: string;
  indoor: boolean;
}

export interface FoodRecord {
  name: string;
  type: "Veg" | "Non-Veg";
  cost: number;
  rating: number;
  category: string;
}

export interface HotelRecord {
  name: string;
  price: number;
  rating: number;
  type: "Budget" | "Mid-range" | "Premium";
  amenities: string[];
  lat: number;
  lon: number;
}

export const LOCAL_ATTRACTIONS: Record<string, AttractionRecord[]> = {
  Bangalore: [
    { id: "att-b-1", name: "Lalbagh Botanical Garden", category: "Nature", cost: 25, duration: "2 hours", walkingMeters: 1500, rating: 4.5, popularity: 90, photoScore: 92, lat: 12.9507, lon: 77.5844, tags: ["Nature", "Photography", "Free/Cheap"], openingHours: "06:00-19:00", indoor: false },
    { id: "att-b-2", name: "Cubbon Park", category: "Nature", cost: 0, duration: "1.5 hours", walkingMeters: 1200, rating: 4.6, popularity: 95, photoScore: 88, lat: 12.9733, lon: 77.5912, tags: ["Nature", "Photography", "Free"], openingHours: "06:00-19:00", indoor: false },
    { id: "att-b-3", name: "Bangalore Palace", category: "Historical", cost: 230, duration: "2 hours", walkingMeters: 800, rating: 4.4, popularity: 85, photoScore: 95, lat: 12.9987, lon: 77.5921, tags: ["Historical", "Photography"], openingHours: "10:00-17:30", indoor: false },
    { id: "att-b-4", name: "Tipu Sultan's Summer Palace", category: "Historical", cost: 15, duration: "1 hour", walkingMeters: 400, rating: 4.2, popularity: 75, photoScore: 85, lat: 12.9593, lon: 77.5737, tags: ["Historical", "Free/Cheap"], openingHours: "08:30-17:30", indoor: false },
    { id: "att-b-5", name: "Vidhana Soudha & Attara Kacheri", category: "Historical", cost: 0, duration: "1 hour", walkingMeters: 500, rating: 4.7, popularity: 92, photoScore: 96, lat: 12.9796, lon: 77.5906, tags: ["Historical", "Photography", "Free"], openingHours: "09:00-18:00", indoor: false },
    { id: "att-b-6", name: "Commercial Street", category: "Shopping", cost: 200, duration: "2 hours", walkingMeters: 1000, rating: 4.3, popularity: 88, photoScore: 80, lat: 12.9822, lon: 77.6083, tags: ["Shopping"], openingHours: "10:00-21:30", indoor: false },
    { id: "att-b-7", name: "Visvesvaraya Museum", category: "Museum", cost: 85, duration: "2 hours", walkingMeters: 600, rating: 4.5, popularity: 80, photoScore: 78, lat: 12.9754, lon: 77.5963, tags: ["Historical"], openingHours: "10:00-18:00", indoor: true },
    { id: "att-b-8", name: "Nandi Hills Peak", category: "Nature", cost: 20, duration: "3 hours", walkingMeters: 2000, rating: 4.8, popularity: 99, photoScore: 98, lat: 13.3702, lon: 77.6835, tags: ["Nature", "Photography"], openingHours: "06:00-18:00", indoor: false },
    { id: "att-b-9", name: "National Gallery of Modern Art", category: "Museum", cost: 20, duration: "1.5 hours", walkingMeters: 700, rating: 4.5, popularity: 70, photoScore: 90, lat: 12.9922, lon: 77.5888, tags: ["Historical", "Photography", "Free/Cheap"], openingHours: "10:00-17:00", indoor: true },
  ],
  Mysore: [
    { id: "att-m-1", name: "Mysore Palace (Amba Vilas)", category: "Historical", cost: 100, duration: "2 hours", walkingMeters: 1200, rating: 4.9, popularity: 100, photoScore: 100, lat: 12.3051, lon: 76.6552, tags: ["Historical", "Photography"], openingHours: "10:00-17:30", indoor: false },
    { id: "att-m-2", name: "Chamundi Hill & Temple", category: "Nature", cost: 0, duration: "2 hours", walkingMeters: 800, rating: 4.6, popularity: 90, photoScore: 92, lat: 12.2748, lon: 76.6828, tags: ["Nature", "Historical", "Free"], openingHours: "07:30-14:00", indoor: false },
    { id: "att-m-3", name: "Brindavan Gardens", category: "Nature", cost: 15, duration: "2 hours", walkingMeters: 1500, rating: 4.4, popularity: 85, photoScore: 90, lat: 12.4230, lon: 76.5721, tags: ["Nature", "Photography", "Free/Cheap"], openingHours: "06:30-20:00", indoor: false },
    { id: "att-m-4", name: "Mysore Zoo", category: "Nature", cost: 100, duration: "3 hours", walkingMeters: 2500, rating: 4.7, popularity: 92, photoScore: 85, lat: 12.3023, lon: 76.6644, tags: ["Nature"], openingHours: "08:30-17:30", indoor: false },
    { id: "att-m-5", name: "St. Philomena's Cathedral", category: "Historical", cost: 0, duration: "1 hour", walkingMeters: 400, rating: 4.5, popularity: 80, photoScore: 94, lat: 12.3213, lon: 76.6582, tags: ["Historical", "Photography", "Free"], openingHours: "06:00-18:00", indoor: true },
    { id: "att-m-6", name: "Devaraja Flower Market", category: "Shopping", cost: 0, duration: "1.5 hours", walkingMeters: 1000, rating: 4.3, popularity: 85, photoScore: 95, lat: 12.3117, lon: 76.6528, tags: ["Shopping", "Photography", "Free"], openingHours: "06:00-21:00", indoor: false },
    { id: "att-m-7", name: "Lalitha Mahal Palace", category: "Historical", cost: 100, duration: "1 hour", walkingMeters: 500, rating: 4.5, popularity: 75, photoScore: 92, lat: 12.2982, lon: 76.6912, tags: ["Historical", "Photography"], openingHours: "09:00-18:00", indoor: false },
  ],
  Coorg: [
    { id: "att-c-1", name: "Abbey Falls Viewpoint", category: "Nature", cost: 15, duration: "1.5 hours", walkingMeters: 800, rating: 4.5, popularity: 95, photoScore: 95, lat: 12.4578, lon: 75.7201, tags: ["Nature", "Photography", "Free/Cheap"], openingHours: "06:00-18:00", indoor: false },
    { id: "att-c-2", name: "Raja's Seat Sunset Viewpoint", category: "Nature", cost: 10, duration: "1 hour", walkingMeters: 400, rating: 4.6, popularity: 90, photoScore: 98, lat: 12.4132, lon: 75.7369, tags: ["Nature", "Photography", "Free/Cheap"], openingHours: "06:00-19:00", indoor: false },
    { id: "att-c-3", name: "Dubare Elephant Camp", category: "Nature", cost: 100, duration: "3 hours", walkingMeters: 1200, rating: 4.4, popularity: 88, photoScore: 85, lat: 12.3689, lon: 75.9015, tags: ["Nature", "Leisure"], openingHours: "09:00-17:00", indoor: false },
    { id: "att-c-4", name: "Namdroling Golden Temple", category: "Historical", cost: 0, duration: "1.5 hours", walkingMeters: 600, rating: 4.8, popularity: 96, photoScore: 96, lat: 12.4302, lon: 75.9682, tags: ["Historical", "Photography", "Free"], openingHours: "06:00-20:00", indoor: true },
    { id: "att-c-5", name: "Talakaveri Holy Spring", category: "Historical", cost: 0, duration: "2 hours", walkingMeters: 1000, rating: 4.7, popularity: 80, photoScore: 94, lat: 12.3857, lon: 75.4879, tags: ["Historical", "Nature", "Free"], openingHours: "06:00-18:00", indoor: false },
  ],
};

export const LOCAL_FOOD: Record<string, FoodRecord[]> = {
  Bangalore: [
    { name: "Mavalli Tiffin Room (MTR)", type: "Veg", cost: 150, rating: 4.6, category: "South Indian" },
    { name: "Vidyarthi Bhavan Masala Dosa", type: "Veg", cost: 100, rating: 4.7, category: "South Indian" },
    { name: "Toit Craft Brewpub", type: "Non-Veg", cost: 800, rating: 4.5, category: "Continental" },
    { name: "Nagarjuna Andhra Meals", type: "Non-Veg", cost: 350, rating: 4.4, category: "Andhra Meals" },
    { name: "Corner House Death by Chocolate", type: "Veg", cost: 120, rating: 4.8, category: "Desserts" },
    { name: "Veena Stores Malleshwaram", type: "Veg", cost: 60, rating: 4.6, category: "Street Food" },
  ],
  Mysore: [
    { name: "Hotel Original Mylari Dosa", type: "Veg", cost: 80, rating: 4.8, category: "South Indian" },
    { name: "Guru Sweet Mart Ghee Mysore Pak", type: "Veg", cost: 50, rating: 4.7, category: "Traditional Desserts" },
    { name: "RRR Biryani & Andhra Restaurant", type: "Non-Veg", cost: 300, rating: 4.5, category: "Andhra/Biryani" },
    { name: "Anima Madhva Heritage Bhavan", type: "Veg", cost: 180, rating: 4.6, category: "Traditional Thali" },
  ],
  Coorg: [
    { name: "Coorg Food Cabin Pandi Curry", type: "Non-Veg", cost: 250, rating: 4.5, category: "Kodava Cuisine" },
    { name: "The Thall Coorg Pure Veg Restaurant", type: "Veg", cost: 180, rating: 4.2, category: "South Indian" },
    { name: "Tiger Tiger Coorg Specialty", type: "Non-Veg", cost: 300, rating: 4.6, category: "Kodava Specialty" },
  ],
};

export const LOCAL_HOTELS: Record<string, HotelRecord[]> = {
  Bangalore: [
    { name: "Laika Heritage Youth Hostel, Bengaluru", price: 450, rating: 4.6, type: "Budget", amenities: ["Free Wi-Fi", "Bunk Beds", "Social Lounge"], lat: 12.9634, lon: 77.6039 },
    { name: "SaffronStay Metro Deluxe Budget Inn", price: 800, rating: 4.1, type: "Budget", amenities: ["AC", "Free Breakfast"], lat: 12.9767, lon: 77.5713 },
    { name: "Radha Regent Electronic City", price: 3500, rating: 4.4, type: "Mid-range", amenities: ["AC", "Gym", "Restaurant", "Pool"], lat: 12.8452, lon: 77.6602 },
    { name: "The Taj West End Heritage Gardens", price: 15000, rating: 4.9, type: "Premium", amenities: ["AC", "Spa", "Luxury Gardens", "Valet Parking"], lat: 12.9869, lon: 77.5932 },
  ],
  Mysore: [
    { name: "Zostel Mysore Heritage Palace", price: 500, rating: 4.7, type: "Budget", amenities: ["Free Wi-Fi", "Lounge", "Cycling Tours"], lat: 12.3095, lon: 76.6553 },
    { name: "Roopa Elite Boutique Hotel", price: 2200, rating: 4.3, type: "Mid-range", amenities: ["AC", "Pool", "Restaurant"], lat: 12.3156, lon: 76.6586 },
    { name: "Grand Mercure Palace View Mysore", price: 5500, rating: 4.6, type: "Premium", amenities: ["AC", "Rooftop Pool", "Spa", "Free Parking"], lat: 12.3009, lon: 76.6476 },
    { name: "Lalitha Mahal Royal Palace Hotel", price: 8500, rating: 4.5, type: "Premium", amenities: ["AC", "Royal Suites", "Tennis Courts"], lat: 12.2982, lon: 76.6912 },
  ],
  Coorg: [
    { name: "Zostel Coorg Coffee Plantation (Madikeri)", price: 600, rating: 4.6, type: "Budget", amenities: ["Free Wi-Fi", "Campfire", "Hiking Trails"], lat: 12.4218, lon: 75.7392 },
    { name: "Coorg Cliff Resort & Infinity Pool", price: 4500, rating: 4.4, type: "Mid-range", amenities: ["Infinity Pool", "AC", "Gym"], lat: 12.3842, lon: 75.7312 },
    { name: "The Tamara Coorg Luxury Plantation", price: 18000, rating: 4.9, type: "Premium", amenities: ["Luxury Villas", "Spa", "Private Waterfalls"], lat: 12.3689, lon: 75.9015 },
  ],
};

export const CITY_CENTERS: Record<string, { lat: number; lon: number }> = {
  Bangalore: { lat: 12.9756, lon: 77.6068 },
  Mysore: { lat: 12.3052, lon: 76.6552 },
  Coorg: { lat: 12.4244, lon: 75.7382 },
};

export function resolveCityKey(destination: string): string {
  const destClean = destination.trim().toLowerCase();
  if (destClean.includes("mysore") || destClean.includes("mysuru")) return "Mysore";
  if (destClean.includes("coorg") || destClean.includes("madikeri")) return "Coorg";
  return LOCAL_ATTRACTIONS[destination] ? destination : "Bangalore";
}
