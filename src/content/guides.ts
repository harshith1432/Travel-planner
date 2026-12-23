import { msg } from "../i18n";

/**
 * Advice for five pilgrimage places. Rules and times change, so every guide links the official
 * site and shows when the text was last read by a person. Do not add exact prices or times.
 */
export interface Guide {
  /** Matches the start of the destination's name. */
  matches: string[];
  title: string;
  reviewedOn: string;
  links: { label: string; url: string }[];
  before: string[];
  rules: string[];
  elders: string[];
}

export const GUIDES: Guide[] = [
  {
    matches: ["Varanasi"],
    title: msg("Kashi Vishwanath and the ghats"),
    reviewedOn: "2026-12-23",
    links: [{ label: msg("Kashi Vishwanath Temple Trust"), url: "https://www.shrikashivishwanath.org/" }],
    before: [
      msg("Book aarti or special darshan only on the temple trust's own site."),
      msg("The evening Ganga aarti at Dashashwamedh Ghat fills up early. Arrive about an hour before."),
    ],
    rules: [
      msg("Phones, bags and electronic items are usually not allowed inside. Use the official lockers."),
      msg("Wear modest clothes that cover shoulders and knees, and expect security checks."),
    ],
    elders: [msg("Many ghats have steep, uneven steps. A boat shows the ghats without climbing them."), msg("Ask at the temple help desk about wheelchairs and a shorter line.")],
  },
  {
    matches: ["Puri"],
    title: msg("Jagannath Temple"),
    reviewedOn: "2026-12-23",
    links: [
      { label: msg("Jagannath Temple administration"), url: "https://www.shreejagannatha.in/" },
      { label: msg("Government advice on religious sites"), url: "https://pbdindia.gov.in/religious-sites-advisory" },
    ],
    before: [msg("Around Rath Yatra, in June or July, the town is extremely crowded. Book a room and train early."), msg("Agree on any amount with a priest or guide before you start.")],
    rules: [
      msg("Only Hindus may enter the main temple. Others can see it from outside, for example from a nearby roof."),
      msg("There is a dress code: no shorts, ripped jeans, skirts or sleeveless clothes."),
      msg("Phones, cameras and leather items are not allowed inside."),
    ],
    elders: [msg("Entry is by steps and the stone floor gets very hot. Go early in the morning.")],
  },
  {
    matches: ["Amritsar"],
    title: msg("Golden Temple"),
    reviewedOn: "2026-12-23",
    links: [{ label: msg("SGPC, which runs the Golden Temple"), url: "https://sgpc.net/" }],
    before: [msg("Entry and the langar meal are free for everyone."), msg("SGPC has warned about fake sites that sell rooms. Follow the room link on its own site.")],
    rules: [msg("Cover your head, take off your shoes and wash your feet before you enter."), msg("Tobacco and alcohol are forbidden. Ask before taking photos.")],
    elders: [msg("The line for the inner shrine is long. Early morning or late evening is usually calmer."), msg("The marble path is slippery when wet, and hot at midday.")],
  },
  {
    matches: ["Tirupati"],
    title: msg("Tirumala Venkateswara Temple"),
    reviewedOn: "2026-12-23",
    links: [{ label: msg("Tirumala Tirupati Devasthanams (TTD)"), url: "https://ttdevasthanams.ap.gov.in/" }],
    before: [
      msg("Darshan tickets and rooms can sell out weeks ahead. Book only on the official TTD site or app."),
      msg("Carry the same photo ID that you used for booking."),
      msg("Without a ticket, waiting can take many hours. Keep the rest of that day free."),
    ],
    rules: [msg("Traditional dress is expected: dhoti or pyjama with an upper cloth for men, saree or salwar with dupatta for women."), msg("Phones and cameras are not allowed inside. Use the free deposit counters.")],
    elders: [msg("TTD has special darshan for senior citizens, disabled people and parents with babies. Check the times on its site."), msg("Take a bus or cab up the hill. The footpath has thousands of steps.")],
  },
  {
    matches: ["Haridwar", "Rishikesh"],
    title: msg("Ganga aarti and the Char Dham road"),
    reviewedOn: "2026-12-23",
    links: [
      { label: msg("Official Char Dham registration"), url: "https://registrationandtouristcare.uk.gov.in/" },
      { label: msg("Uttarakhand Tourism"), url: "https://uttarakhandtourism.gov.in/" },
    ],
    before: [
      msg("Going on to Kedarnath, Badrinath, Gangotri or Yamunotri? Registration on the official site is required."),
      msg("The evening aarti at Har Ki Pauri starts around sunset, so the time changes through the year."),
      msg("During the Kanwar Yatra, in July or August, roads close and hotels fill up."),
    ],
    rules: [msg("Meat and alcohol are banned in Haridwar and in much of Rishikesh.")],
    elders: [msg("The river is fast and cold. Hold the chains on the bathing steps."), msg("Some temples are uphill. Ask whether the ropeway is running.")],
  },
];

export const SCAM_WARNING = {
  text: msg("Fake sites sell helicopter seats, rooms and darshan tickets. Never pay through a WhatsApp number or an advertisement. If you were cheated, call 1930."),
  url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2122832",
};

export const guideFor = (destination: string) => GUIDES.find((guide) => guide.matches.some((name) => destination.startsWith(name)));
