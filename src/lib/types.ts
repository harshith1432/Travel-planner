import type { SerializedTrip, publicView } from "../../server/trips/service";

/** What a value looks like after a trip through JSON. */
type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T;

export type Trip = Json<SerializedTrip>;
export type TripDay = Trip["days"][number];
export type Stop = TripDay["activities"][number];
export type Leg = Trip["legs"][number];
export type PublicTrip = Json<ReturnType<typeof publicView>>;

export interface TripSummary {
  id: string;
  isOwner: boolean;
  currentLocation: string;
  destination: string;
  startDate: string | null;
  durationDays: number;
  travelersCount: number;
  totalBudget: number;
  estimatedTotalCost: number;
}

export interface Group {
  you: string;
  yourPrefs: Preferences | null;
  members: { id: string; name: string; role: "owner" | "editor" | "viewer"; isGuest: boolean; hasAnswered: boolean }[];
  summary: { answered: number; interests: { name: string; votes: number }[]; fitsBudget: { yes: number; of: number } | null };
  links: { id: string; token: string; kind: "view" | "invite"; role: string; expiresAt: string }[];
  polls: { id: string; question: string; isClosed: boolean; yourVote: number | null; options: { text: string; votes: number }[] }[];
}
export interface Preferences {
  interests: string[];
  pace: "Relaxed" | "Moderate" | "Packed";
  maxBudget: number | null;
  avoidStairs: boolean;
  mustSee: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  paymentMethod: string;
  timestamp: string;
  paidById: string | null;
  note: string | null;
  shares: { memberId: string; amountPaise: number }[];
}
export interface Payment {
  fromId: string;
  toId: string;
  amountPaise: number;
}
export interface Money {
  members: { id: string; name: string; active: boolean; balancePaise: number }[];
  expenses: Expense[];
  settlements: (Payment & { id: string; paidAt: string })[];
  suggestedPayments: Payment[];
}

export interface Safety {
  contacts: { name: string; phone: string }[];
  checkInsEnabled: boolean;
  checkIns: { id: string; contactName: string; contactEmail: string; status: string; dueAt: string; note: string }[];
}
