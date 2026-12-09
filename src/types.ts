/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Shared type definitions for Travel Saathi AI

export interface TripRequest {
  currentLocation: string;
  destination: string;
  budget: number;
  durationDays: number;
  travelersCount: number;
  travelStyle: string; // "Budget", "Luxury", "Balanced", "Adventure", "Cultural"
  interests: string[];
  transportPreference: string[]; // "Bus", "Train", "Flight", "Cab", "Metro"
  foodPreference: string; // "Veg", "Non-Veg", "No Preference", "Local Street Food"
  hotelPreference?: string;
  pace?: "Relaxed" | "Moderate" | "Packed";
  wakeTimePreference?: "Early" | "Standard" | "Late";
  arrivalTime?: string;
  departureTime?: string;
  mobilityConstraint?: string;
  mustSee?: string[];
  safetyFlag?: boolean;
  indoorOutdoorTolerance?: string;
}

export interface TransportLeg {
  mode: "Walk" | "Auto" | "Metro" | "Cab";
  distanceKm: number;
  estMinutes: number;
  estCost: number;
}

export interface ActivityItem {
  id: string;
  time: string; // e.g. "09:00 AM"
  activity: string;
  location: string;
  cost: number;
  duration: string; // e.g. "2 hours"
  type: "Food" | "Sightseeing" | "Shopping" | "Transport" | "Hotel" | "Leisure";
  walkingDistanceMeters?: number;
  expectedCrowd?: "Low" | "Medium" | "High";
  weatherConstraint?: string;
  bookingStatus?: "not_required" | "available" | "booked";
  bookingId?: string;
  openingHours?: string;
  transportFromPrevious?: TransportLeg | null;
  bufferMinutesAfter?: number;
  warning?: string;
  lat?: number | null;
  lon?: number | null;
}

export interface DayItinerary {
  dayNumber: number;
  title: string;
  date: string;
  activities: ActivityItem[];
}

export interface TransportOption {
  id: string;
  type: "Bus" | "Train" | "Flight" | "Cab" | "Metro";
  providerName: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  duration: string;
  status: "Available" | "Booked" | "Delayed" | "Cancelled";
  bookingId?: string;
  score?: number; // quality match score
}

export interface AccommodationOption {
  id: string;
  hotelName: string;
  rating: number;
  pricePerNight: number;
  amenities: string[];
  locationDescription: string;
  distanceFromCenter: string;
  status: "Available" | "Booked";
  bookingId?: string;
  lat?: number;
  lon?: number;
}

export interface BudgetSavingsSuggestion {
  originalCost: number;
  optimizedCost: number;
  itemCategory: string;
  suggestionText: string;
  alternativeItemName: string;
  isApplied: boolean;
}

export interface ItineraryResponse {
  tripId: string;
  currentLocation: string;
  destination: string;
  totalBudget: number;
  durationDays: number;
  travelStyle: string;
  estimatedTotalCost: number;
  remainingBudget: number;
  dayByDay: DayItinerary[];
  transportOptions: TransportOption[];
  hotelOptions: AccommodationOption[];
  budgetOptimization: {
    appliedSavings: number;
    remainingDifference: number;
    suggestions: BudgetSavingsSuggestion[];
  };
}

// Booking statuses
export interface BookingConfirmation {
  id: string;
  tripId: string;
  type: "Hotel" | "Bus" | "Train" | "Flight" | "Cab" | "Activity";
  title: string; // e.g. "Metro Hotel, Bangalore"
  provider: string;
  referenceNumber: string;
  cost: number;
  bookingTime: string;
  details: Record<string, any>;
  status: "Confirmed" | "Cancelled" | "Pending";
}

// Live Guide alerts & triggers
export interface LiveGuideAlert {
  id: string;
  type: "Weather" | "Traffic" | "Crowd" | "Delay" | "System";
  severity: "Info" | "Warning" | "Critical";
  message: string;
  affectedActivityId?: string;
  suggestedAlternative?: string;
  timestamp: string;
  isApplied?: boolean;
}

// Travel Companion
export interface CompanionProfile {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female" | "Non-binary";
  avatar: string;
  languages: string[];
  interests: string[];
  travelStyle: string;
  verificationStatus: "Verified" | "Premium" | "Pending";
  rating: number;
  trustScore: number; // e.g. 98 (out of 100)
  currentRoute?: {
    from: string;
    to: string;
    date: string;
  };
}

export interface CompanionMatch {
  companionId: string;
  matchPercentage: number;
  sharedInterests: string[];
  status: "none" | "sent" | "received" | "accepted" | "rejected";
}

export interface CompanionMessage {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  timestamp: string;
}

// Expense Tracking
export interface ExpenseItem {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  category: "Food" | "Shopping" | "Hotel" | "Transport" | "Tickets" | "Other";
  timestamp: string;
  paymentMethod: "UPI" | "Cash" | "Card";
}

// Safety / SOS Contact
export interface SafetyContact {
  name: string;
  type: "Hospital" | "Police Station" | "Women Safety Helpline" | "Emergency Contact";
  phone: string;
  distance: string;
  address: string;
}

export interface SafetyStatus {
  isSOSActive: boolean;
  sosTriggerTime?: string;
  liveLocationShared: boolean;
  contacts: SafetyContact[];
  nearestSafeZone: string;
}

export interface OptimizedPlan extends ItineraryResponse {
  planType: "A" | "B" | "C" | "D" | "E";
  planName: string; // e.g. "Maximum Attractions", "Least Cost", etc.
  walkingDistanceKm: number;
  attractionsCount: number;
  pros: string[];
  cons: string[];
  overallScore: number;
  recommendedTransport: string;
}

