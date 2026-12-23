import type { Money, Trip } from "./types";

/** Trips kept on this device, and expenses waiting for a connection. */

const NAME = "travel-saathi";
/** Emergency contacts are in localStorage, so the call buttons show at once. */
export const CONTACTS_KEY = "contacts";
type Store = "trips" | "money" | "expenses";
export interface Saved<T> {
  id: string;
  savedAt: string;
  value: T;
}
export interface QueuedExpense {
  id: string;
  tripId: string;
  body: Record<string, unknown>;
}

let database: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      for (const store of ["trips", "money", "expenses"]) request.result.createObjectStore(store, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}

async function run<T>(store: Store, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = action(db.transaction(store, mode).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Saving is a bonus: private browsing can refuse storage, and the app must still work. */
const quietly = <T,>(work: Promise<T>, fallback: T) => work.catch(() => fallback);

export const saveTrip = (trip: Trip) => quietly(run("trips", "readwrite", (s) => s.put({ id: trip.id, savedAt: new Date().toISOString(), value: trip })), undefined);
export const savedTrip = (id: string) => quietly<Saved<Trip> | undefined>(run("trips", "readonly", (s) => s.get(id)), undefined);
export const savedTrips = () => quietly<Saved<Trip>[]>(run("trips", "readonly", (s) => s.getAll()), []);
export const forgetTrip = async (id: string) => {
  for (const store of ["trips", "money"] as const) await quietly(run(store, "readwrite", (s) => s.delete(id)), undefined);
};

export const saveMoney = (tripId: string, value: Money) => quietly(run("money", "readwrite", (s) => s.put({ id: tripId, savedAt: new Date().toISOString(), value })), undefined);
export const savedMoney = (tripId: string) => quietly<Saved<Money> | undefined>(run("money", "readonly", (s) => s.get(tripId)), undefined);

/** This one may fail loudly: a lost expense must not look saved. */
export const queueExpense = (expense: QueuedExpense) => run("expenses", "readwrite", (s) => s.put(expense));
export const queuedExpenses = async (tripId: string) => (await quietly<QueuedExpense[]>(run("expenses", "readonly", (s) => s.getAll()), [])).filter((e) => e.tripId === tripId);
export const unqueueExpense = (id: string) => quietly(run("expenses", "readwrite", (s) => s.delete(id)), undefined);

export async function clearOffline(): Promise<void> {
  for (const store of ["trips", "money", "expenses"] as const) await quietly(run(store, "readwrite", (s) => s.clear()), undefined);
  localStorage.removeItem(CONTACTS_KEY);
}
