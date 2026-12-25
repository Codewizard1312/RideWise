# RideWise Manual Testing Guide (Web & Physical Android Device)

Automated tests verify API schemas, deep-link URL generation across Delhi NCR routes, allowlist security, and UI component rendering. Because physical provider apps (**Uber**, **Ola**, **Rapido**) can alter or reject incoming Android App Links based on client version and regional rollout, run this manual checklist before production promotion.

## Test Routes (Delhi NCR)

1. **Khanpur -> India Gate** (`28.5136, 77.2329` -> `28.6129, 77.2295`)
2. **Saket Metro Station -> Connaught Place** (`28.5205, 77.2016` -> `28.6315, 77.2167`)
3. **New Delhi Railway Station -> IGI Airport Terminal 3** (`28.6419, 77.2194` -> `28.5562, 77.1000`)
4. **NIT Faridabad -> CyberHub Gurugram** (`28.4089, 77.3178` -> `28.4950, 77.0895`)

## Checklist A — Physical Android Device (Expo Dev Build / APK)

Prerequisites: Android 11+ physical phone with latest **Uber**, **Ola**, and **Rapido** installed from Google Play.

1. Build or run RideWise Android with updated config plugin (`apps/mobile/plugins/withProviderQueries.js` in `app.json`):
   - `npx expo prebuild --platform android`
   - `npx expo run:android` (or EAS development build)
2. Compare one Delhi NCR route (e.g. **Saket Metro Station -> Connaught Place**).
3. **Uber Mode A (`View All Rides`)**:
   - Tap **View All Rides in Uber** -> **Launch Uber (Prefilled)**.
   - Verify Uber opens directly with **Saket Metro Station** as Pickup and **Connaught Place** as Dropoff, showing Bike (Moto), Auto, Uber Go, Premier, and XL.
   - **[Pending physical device verification]**
4. **Uber Mode B (`Book Selected Ride`)**:
   - Select **Uber Go** -> tap **Book Selected Ride**.
   - Verify pickup/dropoff are populated and confirm whether your city `product_id` (if configured) highlights Uber Go.
   - **[Pending physical device verification]**
5. **App Missing Fallback**:
   - Uninstall or test on an emulator without Uber installed -> tap **Launch Uber**.
   - Verify RideWise safely falls back to Google Play Store (`com.ubercab`) or `https://m.uber.com/ul/...`.
6. **Ola & Rapido Honest Handoff**:
   - Select **Ola** (without `OLA_APP_TOKEN`) or **Rapido** -> verify UI displays **Open Ola** / **Open Rapido** (never falsely claiming automated prefill).
   - Tap **Copy / Share Journey Details**, launch the provider app, and paste pickup & drop addresses cleanly.
   - **[Pending physical device verification]**
7. **AppState Resume & Context Persistence**:
   - Switch back to RideWise via Android Recents after opening Uber/Ola/Rapido.
   - Verify the active `JourneyContext` banner appears and pickup, destination, and quotes remain intact without recalculating.

## Checklist B — Web & Mobile Chrome Browser

1. Verify `Uber`, `Ola`, and `Rapido` logos render crisp SVGs without distortion in both **Light** and **Dark** themes across `/`, `/compare/[searchId]`, `/rides/[searchId]/[quoteId]`, `/booking`, and `/admin`.
2. On `/compare/[searchId]`, refresh the browser (`F5`) and verify `JourneyContext` remains populated on `/booking`.
3. On `/booking`, click **Copy Journey Details** and confirm clipboard contents contain exact pickup & destination addresses.
4. Test with browser popup blocker enabled and verify RideWise surfaces the inline recovery alert + direct anchor links.
