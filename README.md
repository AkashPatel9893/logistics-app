# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

# logistics-app

## Open work (customer app)

What was built and tested in this app. The open task list for all three apps is
[../FRONTEND_TODO.md](../FRONTEND_TODO.md); backend needs are in [../BACKEND_TODO.md](../BACKEND_TODO.md).

- **Sign-up (29 November):** Login → OTP → Complete your profile (name, read-only phone, and a
  required "I confirm I am 18 years or older" checkbox) → Home. "Complete Profile & Continue"
  stays disabled until the box is ticked; it is sent as `age_confirmed: true` with
  `PUT /customers/me`.
- **Stop instructions:** the pickup, drop and stop details sheet has an optional "Instructions for
  the driver" field (up to 1000 characters), sent as each stop's `instruction` and shown in
  quotes under that stop on the order.
- **Pull to refresh:** Home, Orders, Account, Payments, Saved addresses, Help & support and Offers
  refetch their own queries via `usePullToRefresh` (`src/hooks`) and `AppRefreshControl`.
- **Review Booking (30 November):** a compact "Pay by" button left of Book opens the payment
  mode sheet: Cash or UPI, both paid to the driver after delivery. It and the goods type are
  remembered on the phone and preselected next time;
  sign-out clears both. The choice goes with the order as `payment_method` (CASH | UPI); the
  order shows `chosen_payment_method` until a payment is made, and the driver sees it. With no CMS
  "recommended" vehicle, Tata Ace is shown as Recommended on Select Vehicle. Vehicle cards show
  "X min away" (nearest free driver, from `/vehicles/nearby`) and "Y min trip" (the quote's
  `duration_seconds`, else distance × 3 min/km); no Google call from the app.
- **Run:** launch iOS against Metro on port 8081. An old dev-client bundler on 8083 once served a
  stale localhost build ("No internet connection").
- **Popups:** every message and error uses `Alert.alert(...)` from `@/lib/app-alert` (same call as
  React Native's), drawn by `AppAlertHost` (mounted in the root layout) as an in-app card: warning
  icon for problems, two buttons side by side or three and more stacked, the cancel one grey and
  the main one orange (red when destructive). Don't import `Alert` from `react-native`.
- **Driver on the tracking map:** a top-down vehicle glides between GPS updates and turns with the
  heading (`GlidingDriverMarker` in `tracking-map.tsx`). It is wrapped with `asMapLayer`:
  AppMapView draws only direct `AppMapMarker` children and marked layers inside the map, and any
  other child as an overlay outside it (where it showed nothing until 2 December).
- **Launch splash:** `expo-splash-screen` (plugin in `app.config.ts`, app background colour) keeps
  the native splash up until the first screen has drawn (`src/lib/splash.ts`, hidden from the root
  layout, at most 4 s). Without it the app showed a blank screen for 2–3 s after the splash.
  Changing the splash needs a native rebuild.
- **Booking redesign (11–12 November):** checked on the Android emulator only. Still to do: place
  one test order with a goods type and check it on AWS and in the CMS; fix the first quote failing
  right after an app restart; check iOS and dark mode; check the live trip screen and cancel flow
  with a live order. Removed until the API backs them: booking rules, restricted items, payment
  picker, GSTIN, help answers, Terms/Privacy/Invite links, banner images, the customer's rating
  star. Unused artwork remains in `assets/images/banners/`. The pickup "X mins" comes from
  `GET /vehicles/nearby`; not seen yet with drivers online.
- **Push notifications (17 November):** done in code, not run on a device. Needs a native rebuild;
  Firebase `google-services.json` is in the app root. Waiting on BACKEND_TODO B34. Not started: the
  lock-screen trip card (Android ongoing notification, then an iOS Live Activity).
- **Business enquiries (17 November):** opens the website's business page in a web view (rebuild
  first). Set `EXPO_PUBLIC_BUSINESS_URL` to the production page before release; only the `www.`
  host serves it.
- **Tracking:** the marker glides along the road, the passed route greys out, the ETA counts down
  steadily, stillness badges ("Loading at pickup · 6 min"), a weak-signal note instead of a frozen
  map, titles from "Finding driver" to "Delivered".
- **From product (MOM):** a "Turn on location" button when location is off; pickup and drop
  floating over the map; a "Read before ordering" sheet per vehicle type; UPI options next to cash;
  a prohibited-goods notice; Order history easy to reach in Account; a business account enquiry.
- **To verify on AWS:** every order status including `AWAITING_PAYMENT` and failures; delivery-code
  resend; multi-stop sharing (own link and code per receiver, expiry); invoice total; stale
  positions hidden and recovery after reconnect; order history refresh and paging.
- **Design:** finish the Figma comparison; check light and dark mode, accessibility and error
  states.
- **Added 28 November (checked on the Android emulator with real reads; nothing sent):**
  - Log out also ends the session on the server (`POST /auth/logout`, 5 s limit).
  - Chat with the driver: a chat button next to Call on the live trip, from driver assigned until
    payment. Text only; checks for new messages every 5 s.
  - Help & support lists "Your requests" with status. Each opens the replies and a reply box;
    closed requests can't be answered.
  - Trip details on a delivered or failed trip: "Goods damaged or lost?" files a claim and then
    shows its status and agreed amount. Photos are not sent yet: the app has no photo picker, and
    adding `expo-image-picker` needs a native rebuild. Refund status shows when the order has one.
  - Offer banners count views (once per banner per app run) and taps for the CMS.
  - Fares show one total on the vehicle list, tracking and trip details. Booking review shows
    the fare lines too (see "Video feedback, 3 December"). Tips and priority are counted into
    the total, not shown as "+₹X". The invoice PDF has the full breakdown.
  - Chat tried on a live order: messages reach the driver app.
  - Map pin screen shows the address under the pin once the map stops (phone geocoder, no
    Google cost; one lookup per spot, reused by Confirm).
- **Design pass (2 December, against the Uber request flow and the Blueprint):** route rows show
  the address first and the contact under it (Select vehicle, location search, stop list, tracking);
  every forward button in booking is the orange brand button; sentence case in titles and labels
  ("Select vehicle", "Review booking", "Where to drop?"); capacity in kg on Home and Select vehicle;
  the tracking title is the trip stage ("Driver on the way"), the booking number stays in the sheet;
  the driver's plate is drawn as a number plate; the drop/pickup details sheet has a light header;
  recent addresses no longer repeat the city; place search is biased to Bengaluru when the phone's
  location is unknown; vehicles with no driver ETA say "No drivers nearby"; `NO_DRIVER_FOUND` shows
  "No driver found" with "Search again" instead of waiting.
- **Live-trip strip (2 December):** while an order is live, screens outside the tabs (Select
  vehicle, Review booking, Offers, Payments, Saved addresses, Help & support, a support request)
  show `TripStatusStrip` under the header: the stage and the ETA or destination, tap to track (or
  the Orders tab when several are live). It turns solid orange once the driver has arrived. The tab
  screens keep the larger `ActiveRidesDock`; tracking and chat don't need it.
- **Booking fixes (2 December):** booking a stop with no contact asks "Add receiver details"
  (with a button that opens the drop) instead of failing; app-written errors are shown as written,
  not as "No internet connection". Each booked stop is remembered on the device with its contact,
  so "Send again" fills the receiver and opens Select vehicle in one tap (older entries without a
  contact still go through the drop search). Trip details shows "₹425" and "Paid in cash / by UPI"
  once delivered.
  On Select vehicle, "Recommended" (the CMS pick, Tata Ace by default) moves to the first vehicle
  with a driver nearby when its own has none, and that vehicle is preselected.
  The area sent with each stop (all a driver sees before accepting) falls back to the
  neighbourhood when the place name is only the city, so "67/1, Bengaluru" shows as "Ashok Nagar,
  Bengaluru" on the request instead of just "Bengaluru".
- **Video feedback (3 December):**
  - Picking an address from the search list no longer opens the map: only the pickup or drop
    details sheet shows, over a dim backdrop (`noMap` on `/select-location-map`). Tapping the
    backdrop or "Change" goes back to search. "Select on map" still opens the map.
  - Select vehicle shows From and To as separate sections. The vehicle picked on Home is listed
    first with a "Your pick" tag. The selected vehicle has a filled outline and a "Selected" mark.
  - Booking review has a "Fare summary" card. It lists the quote's fare lines as the backend
    sends them (base fare, extra distance, stops, fees, discount in green, tax), then the total.
    This replaces the 28 November "one total only" rule for this screen.
  - Restricted items are listed on the goods card (the first four, then "See all"), not only
    behind a link. The list is still the app's fallback until `/config` sends `restricted_items`
    (B55).
- **Audio feedback (4 December):**
  - Goods type is required only on a customer's first booking (no past orders). After that the
    goods card says "Optional"; booking without one sends general cargo (`BOX`). The last pick is
    still remembered on the phone.
  - Home's vehicle list shows "Arrives in N min" (or "No drivers nearby") for each vehicle, from
    `/vehicles/nearby` at the pickup, refreshed every 30 s (`useNearbyEtas`).
  - Pickup and drop search screens open with a one-line hint of what to do. "Use current
    location" is highlighted on the pickup list, and the pickup map has a labelled "Use current
    location" button instead of a bare icon.
  - The details sheet without a map has no collapse chevron.
- **How it works, once (3 December):** the three steps (set pickup and drop, choose a vehicle,
  track and share the code) open as a bottom sheet over Home the first time Home is shown on the
  phone, after the location prompt if that is up. "Got it" or closing it sets `how_it_works_seen`
  in MMKV (per phone, not per account), so it never shows again; clearing app data brings it
  back. The section is no longer on Home itself (`how-it-works-sheet.tsx`).
