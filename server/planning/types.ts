export interface TransportLeg {
  mode: "Walk" | "Auto" | "Metro" | "Cab";
  distanceKm: number;
  estMinutes: number;
  estCost: number;
}

export interface PlanActivity {
  id: string;
  time: string;
  activity: string;
  location: string;
  cost: number;
  duration: string;
  type: "Food" | "Sightseeing" | "Shopping" | "Transport" | "Hotel" | "Leisure";
  walkingDistanceMeters: number;
  expectedCrowd: "Low" | "Medium" | "High";
  weatherConstraint: string;
  bookingStatus: "not_required" | "available" | "booked";
  bookingId?: string;
  openingHours?: string;
  indoor?: boolean;
  lat?: number;
  lon?: number;
  transportFromPrevious?: TransportLeg | null;
  bufferMinutesAfter?: number;
  warning?: string;
}

export interface PlanDay {
  dayNumber: number;
  title: string;
  date: string;
  activities: PlanActivity[];
}

export interface TransportOption {
  id: string;
  type: string;
  providerName: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  duration: string;
  status: string;
}

export interface HotelOption {
  id: string;
  hotelName: string;
  rating: number;
  pricePerNight: number;
  amenities: string[];
  locationDescription: string;
  distanceFromCenter: string;
  status: string;
  lat?: number;
  lon?: number;
}

export interface BudgetSuggestion {
  originalCost: number;
  optimizedCost: number;
  itemCategory: string;
  suggestionText: string;
  alternativeItemName: string;
  isApplied: boolean;
}

export interface GeneratedPlan {
  tripId: string;
  planType: "A" | "B" | "C" | "D" | "E";
  planName: string;
  currentLocation: string;
  destination: string;
  totalBudget: number;
  durationDays: number;
  travelStyle: string;
  estimatedTotalCost: number;
  remainingBudget: number;
  dayByDay: PlanDay[];
  walkingDistanceKm: number;
  attractionsCount: number;
  pros: string[];
  cons: string[];
  overallScore: number;
  recommendedTransport: string;
  transportOptions: TransportOption[];
  hotelOptions: HotelOption[];
  budgetOptimization: {
    appliedSavings: number;
    remainingDifference: number;
    suggestions: BudgetSuggestion[];
  };
}

export interface PlanningInputs {
  currentLocation: string;
  destination: string;
  budget: number;
  durationDays: number;
  travelersCount: number;
  travelStyle: string;
  interests: string[];
  foodPreference: string;
  transportPreference: string[];
  pace: "Relaxed" | "Moderate" | "Packed";
  wakeTimePreference: "Early" | "Standard" | "Late";
  arrivalTime?: string;
  departureTime?: string;
  mobilityConstraint: string;
  mustSee: string[];
  safetyFlag: boolean;
  indoorOutdoorTolerance: string;
}
