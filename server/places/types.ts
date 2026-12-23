export type PlaceCategory = "Historical" | "Nature" | "Temples" | "Museums" | "Shopping" | "Viewpoint" | "Beach" | "Leisure";

/** "published": found on the linked page. "typical": from general knowledge, the traveller must check. */
export type FactStatus = "published" | "typical";

export interface PlaceRecord {
  id: string;
  name: string;
  lat: number;
  lon: number;
  category: PlaceCategory;
  indoor: boolean;
  /** "HH:MM-HH:MM", or null when nobody has recorded it. */
  openingHours: string | null;
  hoursStatus: FactStatus | null;
  /** Weekdays it is closed, 0 = Sunday. */
  closedDays: number[];
  /** Adult ticket for Indian visitors, in rupees. Null means not known, 0 means free. */
  fee: number | null;
  feeStatus: FactStatus | null;
  feeUrl?: string;
  visitMinutes: number;
  /** 0-100. How strongly visitors gather here, used for ordering and "often busy" hints. */
  popularity: number;
  /** True when a visit normally needs many steps. Null when not known. */
  manySteps: boolean | null;
  source: string;
  sourceUrl?: string;
  /** Date a person or a data source last confirmed the record. */
  checkedAt: string | null;
}

export interface DestinationInfo {
  key: string;
  name: string;
  lat: number;
  lon: number;
  source: string;
  sourceUrl?: string;
}

export interface DestinationData extends DestinationInfo {
  places: PlaceRecord[];
}
