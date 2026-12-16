# Weather

![Weather dashboard](weather.png)

A responsive weather dashboard built with React and Vite. Search for a place or use your device location to see current conditions, detailed forecasts, and a local precipitation radar.

## What it does

- Shows current temperature, feels-like temperature, daily high/low, humidity, wind, pressure, visibility, sunrise, and sunset.
- Provides a 24-hour hourly forecast and a 14-day daily forecast. Desktop supports chart and compact-list views; mobile offers an hourly temperature chart with optional rain and wind lines, plus a focused daily list.
- Searches Open-Meteo locations with keyboard-friendly suggestions and lets you save favorite places on desktop and mobile. New favorites store coordinates so reopening a place does not require another city lookup; existing name-only favorites upgrade after a successful lookup.
- Restores the last successfully loaded location on the next visit, while keeping device location available through the location button.
- Shows the last saved forecast (up to 24 hours old) immediately at launch, then refreshes it in the background. If the weather service cannot be reached, the saved forecast stays visible; the Android app can therefore open offline.
- Uses the selected location's own timezone for days, highs and lows, sunrise, sunset, and forecast hours.
- Refreshes weather hourly while the app is visible, checks for stale data when returning to the app, and provides an explicit refresh button with the last successful update time. A failed refresh keeps the previous forecast visible with a retryable error, and retries on its own when a lost connection returns.
- Includes an embedded Windy precipitation radar centered on the selected location.
- Adapts from foldable cover screens to 4K monitors: a phone layout (with a side rail in landscape) below 50rem wide or on short screens, and a dashboard that scales up on large monitors and lists all 14 days as rows on upright tablets.
- Has a dedicated mobile bottom navigation and Settings page for language, units, theme (light, dark, or system), and weather-icon style.
- Supports English and French, metric and imperial units, light, dark, and system themes, and three weather-icon styles.
- Persists units, icon style, language, theme, favorite locations, and the desktop dashboard/radar view preference in the browser.

## Data and services

- [Open-Meteo](https://open-meteo.com/) for weather forecasts and place search
- [BigDataCloud](https://www.bigdatacloud.com/) for reverse geocoding the device location
- [Windy](https://www.windy.com/) for the embedded radar map
- [Capacitor Geolocation](https://capacitorjs.com/docs/apis/geolocation) when running as a native app, with the browser Geolocation API on the web

## Stack

- React 19, TypeScript, and Vite
- Tailwind CSS 4 and Radix UI primitives
- Recharts for forecast charts
- Source Sans 3 for a clear, compact interface typography

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local URL when it starts (usually `http://localhost:5173`). No environment variables are required.

## Other commands

```sh
npm run build    # Type-check and create a production build
npm run lint     # Check source files with ESLint
npm test         # Run weather parsing, location storage, and refresh scheduling checks
npm run preview  # Serve the production build locally
```

## Install as a desktop app

The deployed site includes a web app manifest, so Chromium browsers (Edge, Chrome, Vivaldi) can install it in its own window without tabs or an address bar. In Edge, use **Apps > Install this site as an app**; in Chrome, use **Cast, save, and share > Install page as app**. The title bar follows the selected theme, and the app updates with each deployment. There is no service worker, so launching it requires a connection.

## Android

Android packaging uses Capacitor and requires Java 21 plus the Android SDK.

```sh
npm run android:apk
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Notes

Weather, geocoding, radar, and the web font are external services. The app displays a clear retryable error state when a weather or location request cannot complete. Browser location access requires the visitor’s permission.
