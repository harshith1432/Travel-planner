/**
 * Central government holidays on the list for Delhi. States differ, and dates that follow the
 * moon can move by a day, so the app only says "often busy", never "closed" or "crowded now".
 * Source for 2027: https://www.staffnews.in/ (copy of the DoPT circular), read on 2026-12-23.
 */
export const HOLIDAYS: Record<string, string> = {
  "2027-01-26": "Republic Day",
  "2027-03-10": "Id-ul-Fitr",
  "2027-03-23": "Holi",
  "2027-03-26": "Good Friday",
  "2027-04-15": "Ram Navami",
  "2027-04-19": "Mahavir Jayanti",
  "2027-05-17": "Bakrid",
  "2027-05-20": "Buddha Purnima",
  "2027-06-16": "Muharram",
  "2027-08-15": "Independence Day",
  "2027-08-25": "Janmashtami",
  "2027-10-02": "Gandhi Jayanti",
  "2027-10-09": "Dussehra",
  "2027-10-29": "Diwali",
  "2027-11-14": "Guru Nanak Jayanti",
  "2027-12-25": "Christmas",
};

/** The last year with a checked list. After it the app says that holidays are not known. */
export const HOLIDAYS_KNOWN_FROM = "2027-01-01";
export const HOLIDAYS_KNOWN_UNTIL = "2027-12-31";
