# Travel Saathi

Plan a trip in India that fits your days and your budget. You say where, when and how much. You get
a day-by-day plan that has been checked for opening hours, travel time, arrival time and cost, and
that you can change, share, print and use without a signal.

## What it does

| Part | What you get |
|---|---|
| **Trip form** | A short form, or one sentence in English, Hindi or Hinglish. It tells you first if the trip is not possible and what would make it work. |
| **Plan** | Five plans to choose from, with real dates. Lock, swap, move, add or remove stops, and undo up to 20 changes. |
| **Plan check** | Lists every problem (closed, too late, too far to walk, over budget) and everything that is not known. |
| **Budget** | A low-to-high range for the whole group. Each line says if it is a published price, your own price or an estimate. |
| **Comfort** | Longest walk, no stairs, rest after lunch, toilet stops, food rules, allergies and medicine times. |
| **Tickets** | Your train, bus or flight, with a Plan B for a waitlisted ticket. The first and last day fit around it. |
| **Group** | Invite links, roles, private wishes, votes, and people without an account. |
| **Spending** | Shared expenses split to the paisa, and the easiest way to settle. |
| **Today** | Your next stop, directions, and a hint when you are running late. |
| **Warnings** | Weather for your outdoor stops, with an indoor swap where there is one. Nothing changes until you agree. |
| **Guide** | Holidays, advice for five pilgrimage places, and Hindi phrase cards with sound. |
| **Safety** | 112 and other helplines, your own contacts, a message with your location, and check-ins by email. |
| **Trip pack** | Read-only link, a printed plan with photos, costs and useful numbers, Google Calendar links, calendar file, and offline use on your phone. |
| **Your data** | Download everything stored about you as a PDF, or delete your account. |

The screens are in English and Hindi. Destinations and almost all places on our list have a photo.

### What it does not do

- It does not book or sell anything, and it does not move money.
- It has no live train status, traffic or crowd data. Travel times are estimates from the distance.
- It never contacts the police or an emergency service.
- It has places for 15 destinations (see below). Others are looked up on Wikidata, where opening
  hours and prices are often missing. If nothing reliable is found, it says so and makes no plan.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer and [PostgreSQL](https://www.postgresql.org) 14 or newer.

```bash
git clone https://github.com/harshith1432/Travel-planner.git
cd Travel-planner
npm install

createdb travel_saathi        # or create an empty database in your own way
cp .env.example .env          # then set DATABASE_URL and JWT_SECRET in .env

npx prisma db push            # creates the tables
npm run dev                   # http://localhost:3000
```

No PostgreSQL? With Docker:

```bash
docker run -d --name travel-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=travel_saathi -p 5432:5432 postgres:16
```

The server does not start without `JWT_SECRET`. Everything else in [.env.example](.env.example) is
optional:

| Setting | Without it |
|---|---|
| `GEMINI_API_KEY` | Fixed rules choose the places and read your sentence. All features still work. |
| `SMTP_URL`, `MAIL_FROM`, `PUBLIC_URL` | Password reset and check-in emails are off. |
| `SACHET_ENABLED` | Only weather warnings are shown, no official ones. |
| `VITE_TILE_URL` | Map pictures come from the public OpenStreetMap server. |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app and the API together |
| `npm run lint` | Checks the types |
| `npm test` | Runs the tests |
| `npm run build`, then `npm start` | Builds and runs the finished app |
| `npm run check` | Types, tests and build in one go |
| `npm run places:verify` | Compares our place positions with Wikidata and lists what to look at |

The API tests need a second, **empty** database, because they delete everything in it. Without one
they are skipped.

```bash
createdb travel_saathi_test
export TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/travel_saathi_test"
DATABASE_URL="$TEST_DATABASE_URL" npx prisma db push --skip-generate
npm test
```

## How it works

React 19, Vite and Tailwind in the browser. Express, Prisma and PostgreSQL on the server.

```
shared/            Dates and holidays, used on both sides
server/places/     Places for 15 destinations, and the Wikidata lookup for others
server/planning/   Reads the request, chooses places, sets times, adds up costs, checks the plan
server/trips/      Trip access, edits and undo, weather, money, check-ins, calendar file
server/export/     The PDF with everything stored about a person
server/routes/     The API
src/pages/         Screens
src/trip/          The tabs of one trip
src/content/       Guides, phrase cards, messages and photo credits
src/i18n/          English and Hindi
prisma/            The database tables
tests/             Tests for planning, reading requests, the API, the PDF and the Hindi text
```

**The AI only chooses.** Gemini gets a list of real places and may pick and order them. It cannot add
a place, a time or a price. Code does the timetable and the sums, and the same checker runs on every
plan, whoever made it. If Gemini fails, rules choose instead.

### Places

Bengaluru, Mysuru, Coorg, Goa, Jaipur, Agra, Delhi, Varanasi, Udaipur, Hampi, Kochi, Puri, Tirupati,
Amritsar, and Haridwar with Rishikesh are in [server/places/curated.ts](server/places/curated.ts).

> **Check before you rely on them.** Most opening hours, prices and positions in this list were
> written from general knowledge. The app marks them as "usually" and "estimate". Only prices with a
> link were read from a source.

### Photos

The photos in `public/photos` come from Wikimedia Commons, cropped and made smaller. The photographer,
licence and source of each one are in [src/content/photos.ts](src/content/photos.ts) and on the
**Photo credits** page, which the licences ask for. A new place needs a photo and an entry there,
or its id in `WITHOUT_PHOTO`; `npm test` tells you what is missing. Those places, and the ones that were
looked up on Wikidata, show a plain block.

### Look after these

- `shared/holidays.ts` has the 2027 list only. Add each new year. Outside it, the app says that
  holidays are not known.
- `src/content/guides.ts` shows a warning when a guide was last reviewed more than 180 days ago.
- The Hindi text and the phrase cards have not been checked by a native speaker yet.

## Put it online

The frontend runs on Vercel and the API on Render.

1. **Render:** create a Blueprint from [render.yaml](render.yaml). It makes the database and the API,
   and creates the tables on each deploy. Add `GEMINI_API_KEY` if you have one.
2. **Vercel:** import the repository. [vercel.json](vercel.json) sends `/api/*` to
   `https://travel-saathi-api.onrender.com`. Change that address if your API has another one.

You can also run both on one server with `npm run build` and `npm start`.

The tables are updated with `prisma db push`, so a change to `prisma/schema.prisma` must only add
things. Removing or renaming a column stops the deploy, because it would lose data.

### Emails

Password reset links and check-ins need `SMTP_URL`, `MAIL_FROM` and `PUBLIC_URL`. Without them the
"Forgot your password?" page says that the site cannot send emails yet.

Render's free plan [blocks the usual mail ports](https://render.com/articles/can-i-send-email-over-smtp-from-render)
25, 465 and 587, so pick a mail service that also offers another port, such as 2525. Write an `@` inside
the user name as `%40`: `smtp://me%40example.com:key@smtp.example.com:2525?requireTLS=true`.

For check-ins, the server looks for late ones once a minute, but
**Render's free plan puts the server to sleep, and then no email is sent.** Use a paid plan, or let an
outside scheduler call this every few minutes:

```bash
curl -X POST -H "Authorization: Bearer $JOB_SECRET" https://your-api.example/api/public/jobs/check-ins
```

### Before you use it as a business

Open-Meteo's free weather service and the public OpenStreetMap map server are not meant for a
business or a busy site. Use a paid or own service, and set its address in the settings above. Ask
NDMA for permission before you turn on the SACHET warnings.
