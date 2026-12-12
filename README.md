# Curbside

**Look up street parking rates anywhere in Seattle.**

Deployed url: **https://curbsideparking.web.app**

Curbside is a web app that shows street parking costs for any location in Seattle. Search a neighborhood or business, such as "Fremont" or "Aroom Coffee," pick a day and arrival time, and Curbside will show the paid and free blocks within a 5-minute walk, with each block's rate throughout the day, time limit, PayByPhone zone code and estimated busyness.

Created by Annie Huang.

---

## Features

- **Search any place in Seattle** by name, address or neighborhood, or use **your current location**.
- **Pick a day and arrival time.** 
- **Map of nearby blocks**, colored by price at the chosen time. Click a line to select that block.
- **Block cards** with the street, walking distance, current rate and time limit. 
- **Schedule bar** showing a block's rates throughout the day. **Drag the time marker** or click the bar to change your arrival time.
- **Block details:** maximum stay, PayByPhone zone code (with a copy button), number of spaces, estimated busyness and estimated total cost for your stay.
- **"Free only" toggle** to only show blocks with free street parking.
- **Accounts and saved places:** sign in with email and password, save places you park near often and open them again from the search page.

---

## Tools

| Tool | What it's used for |
|---|---|
| [React](https://react.dev) + [Vite](https://vite.dev) | The app's interface, and the build tool that runs and bundles it |
| [Firebase Authentication](https://firebase.google.com/docs/auth) | Email and password accounts |
| [Cloud Firestore](https://firebase.google.com/docs/firestore) | Each user's saved places |
| [Firebase Hosting](https://firebase.google.com/docs/hosting) | Publishing the live site |
| [Mapbox Search Box API](https://docs.mapbox.com/api/search/search-box/) | Turning a place name into latitude and longitude |
| [Mapbox map tiles](https://docs.mapbox.com/api/maps/styles/) | The light background map |
| [Leaflet](https://leafletjs.com) + [React Leaflet](https://react-leaflet.js.org) | The interactive map |
| [Turf.js](https://turfjs.org) | Finding blocks within walking distance and measuring walking distance |
| [Lucide React](https://lucide.dev) | Icons |
| Browser Geolocation API | "Use my location" search |

## Data sources

All parking data comes from the City of Seattle's open data:

| Dataset | Used for |
|---|---|
| [Blockface](https://data-seattlecitygis.opendata.arcgis.com/datasets/SeattleCityGIS::blockface-1) (Seattle GIS Open Data Portal) | Each block's location, rates by time of day for weekdays, Saturdays and Sundays, paid hours, time limits, peak-hour no-parking times and number of spaces |
| [SDOT Pay Stations](https://data-seattlecitygis.opendata.arcgis.com/datasets/SeattleCityGIS::sdot-pay-stations) | PayByPhone zone codes, matched to blocks by block ID (`ELMNTKEY`) |
| [Paid Parking Occupancy (Last 30 Days)](https://cos-data.seattle.gov/d/rke9-rsvs) (data.seattle.gov) | Estimated busyness by block, hour and day |

---

## Running it on your computer

### 1. Install

You need [Node.js](https://nodejs.org) (version 18 or newer).

```
git clone <this repo's URL>
cd curbside
npm install
```

### 2. Add your keys

Create a file named `.env` in the main project folder (next to `package.json`):

```
VITE_MAPBOX_TOKEN=pk.your-mapbox-public-token

VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

- **Mapbox:** use the default public token from your [Mapbox account](https://account.mapbox.com).
- **Firebase:** create a project in the [Firebase console](https://console.firebase.google.com), add a web app, and copy the values from its `firebaseConfig`. Then:
  - Turn on **Authentication → Sign-in method → Email/Password**.
  - Create a **Firestore Database** and publish these rules, so each user can only read and change their own saved places:

    ```
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        match /users/{userId}/{document=**} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
      }
    }
    ```

`.env` is listed in `.gitignore`, so your keys aren't uploaded to GitHub.

### 3. Add the data files

Put these files in the `public` folder. The names must match exactly, in lowercase.

| File | How to get it |
|---|---|
| `blockface.geojson` | Download the **Blockface** dataset as **GeoJSON** and rename it |
| `paystations.geojson` | Download the **SDOT Pay Stations** dataset as **GeoJSON** and rename it |
| `availability.json` | Run `node scripts/build-availability.mjs`. It downloads summaries of the occupancy data and creates this file. Run it again any time for fresher estimates. |
| `curbside-animation.mp4` | The animation on the search page |

The app still works if `paystations.geojson` or `availability.json` is missing. It just won't show PayByPhone codes or busyness.

### 4. Start it

```
npm run dev
```

Open the address it prints, usually `http://localhost:5173`.

---

## Publishing

```
npm run build
npx firebase-tools deploy
```

`npm run build` creates the finished app in `dist`, including everything in `public`. `firebase.json` publishes `dist` to the `curbsideparking` Hosting site. `index.html` is set to `no-cache`, so visitors get updates right away.

---

## Project structure

```
src/
├── App.jsx              Switches between pages; keeps the place, day, time, user and saved places
├── App.css              All styles
├── firebase.js          Connects to Firebase (Auth and Firestore)
├── helpers.js           Place search, time formatting, rates by day and hour, busyness, current location
├── blockData.js         Turns raw Blockface records into blocks the app can use; finds nearby blocks
├── savedPlaces.js       Saves, removes and loads saved places in Firestore
├── components/
│   ├── Header.jsx       Logo, Search Rates / Parking Map tabs, sign in and out
│   ├── DayChips.jsx     Day-of-the-week picker
│   ├── BlockList.jsx    Block cards
│   ├── ParkingMap.jsx   Map with blocks colored by price
│   └── BlockDetails.jsx Schedule bar, info cards, PayByPhone and Save buttons
└── pages/
    ├── SearchPage.jsx   Home page with the search card and animation
    ├── ResultsPage.jsx  Block list, map and details
    └── SignInPage.jsx   Sign in and create an account
scripts/
└── build-availability.mjs   Builds public/availability.json from the occupancy data
```

---

## Limitations

- **Busyness is an estimate, not live availability.** It's calculated from past parking payments, which the City publishes with a 7-day delay. Cars that don't pay, such as those with disability placards, aren't counted. The City notes that this data shouldn't be used to show where people can find open spaces, so the app labels it "Usually open / busy / full" with a note about where it comes from.
- **PayByPhone zone codes** come from the pay station data. Blocks with no pay station in the data show "See sign" instead. PayByPhone has no public API, so **Open in PayByPhone** copies the code and opens PayByPhone's website rather than opening the app to that zone.
- **Free blocks with a time limit** don't include the limit's length in the data, so the app says to check the posted sign.
- **Space counts for free blocks** may be incomplete outside paid parking areas.
- **Coverage is Seattle only.** Searches are limited to the Seattle area, and Restricted Parking Zone (permit) blocks aren't shown.
- **Rates can change.** Always check the posted signs before parking.

---

## AI use

I used Claude throughout this project: to plan and organize the proposal, explain concepts, write and debug code step by step, check the layout at different screen sizes, and draft this README. I reviewed, tested and edited the code and text, and made the design decisions.

## Agentic Coding
Changes implemented:
First, I found a bug where some streets were saying “Free” on the cards, but then the schedule bar would show prices, so I asked Claude to find and fix this bug. Next, I changed the “Max style: See signs” text to be more transparent and say “Not listed”, to emphasize that it doesn’t show the data because it doesn’t have it, not because I chose not to show it. Next, I added a leaving time input field as well, and had the results page calculate the total price of the stay based on how long the user would be staying there for. There is also warning text if the user will pass the parking time limit for that block. Lastly, I added suggestions in the search bar dropdown with recent searches as well. 

Before agentic coding: https://github.com/annieh04/curbside/commit/9b9d28f3c923e74a46133151d67d20f567cfc7cb

After agentic coding: https://github.com/annieh04/curbside/commit/644021e060eb36987e88fdbca04ed641cbc65044
