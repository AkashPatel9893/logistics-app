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

## Screen sizes (phones, foldables, tablets)

The app adapts to the window width, so it also follows a foldable when it is opened or closed
(no restart). Rules live in `src/components/layout/responsive.tsx`.

- **Under 600 dp** (phones, a closed foldable): full width, as designed.
- **600 dp and wider** (an open foldable, tablets):
  - Normal screens sit in a centred column at most 640 dp wide (set once for every route in
    `src/providers/root-layout.tsx` with `screenLayout`).
  - Map screens (`select-location-map`, `add-stops`, `trip-confirmation`, `order-tracking`,
    `track/[token]`) keep the map full width. Their sheet, route box, search bar and bottom
    button line up in a centred 560 dp column (`useMapOverlayInset`).
  - Every bottom sheet (`AppBottomSheet`, `AppModalBottomSheet`) becomes a centred card at most
    560 dp wide.
- Size content with `useContentWidth()` (the column's width), not the window width.
- iPad: `supportsTablet: true` with `requireFullScreen: true` (portrait only, so no iPad
  split-screen). Needs a native rebuild to take effect.

## Open work (customer app)

What was built and tested in this app. The open task list for all three apps is
[../FRONTEND_TODO.md](../FRONTEND_TODO.md); backend needs are in [../BACKEND_TODO.md](../BACKEND_TODO.md).

- **Sign-up (29 November; terms moved 8 December):** Login → OTP → "What's your name?" → Home.
  The terms are a bottom section of the phone-number screen, not a step of their own: a required
  "I agree to Ryno's [Terms & Conditions]" checkbox (the link opens the Terms & Conditions, whose
  first point is "You must be 18 years or older to use Ryno.") over an "Agree & Continue" button,
  which sends the OTP. The tick is remembered (`STORAGE_KEYS.TERMS_AGREED`), and onboarding still
  sends it as `age_confirmed: true` with `PUT /customers/me`. Onboarding shows the checkbox itself
  only when that agreement is missing (a session from an older build).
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
- **Free Google Maps features (no paid API calls):** all on the map SDK the app already shows
  (`components/media/app-map-view.tsx`):
  - **Ryno light map style** (`LIGHT_MAP_STYLE` in `theme/map-style.ts`): soft grey land, white
    roads, muted business icons, so routes and pins stand out. Dark mode keeps
    `DARK_MAP_STYLE`.
  - **3D buildings and indoor maps** are on; the floor picker is hidden.
  - **Tap a place to set the pin** (`onPlaceTap`): in the location picker, tapping a shop, mall or
    station on the map moves the pin onto it. The address then comes from the phone's own
    geocoder (`expo-location`), which is free, like all the app's reverse geocoding.
  - **Follow driver** on tracking: a button above Recenter rides along with the driver, close in,
    tilted and turned to their direction. Touching the map or Recenter returns to the whole route.
  - **Open in Google Maps** on the pickup and drop rows of order details: a plain Maps URL, with no
    key and no charge.
- **Login (phone number):** `features/auth/screens/login-screen.tsx` opens with the same orange
  hero as Home (`components/login-hero.tsx`: "Welcome to Ryno", "Send anything, anywhere today."
  and the truck) and the phone form in a white card overlapping its bottom edge, like Home's
  booking card. The status bar is light over the orange.
- **Intro (first launch):** `features/auth/screens/welcome-screen.tsx`, three steps with Skip, a
  pill page indicator and Next / Get started. The steps are stacked and driven by one timed
  `position` value (not a scroll view), so two steps never show at once: the leaving one blurs
  (`filter: blur`), shrinks a touch and fades out, then the next sharpens out of a heavy blur,
  artwork first and copy a beat later. A swipe scrubs the same blend and settles on release; it
  auto-advances every 3.5 s (looping back without flashing the middle step) unless reduce motion
  is on. Where the platform ignores the blur filter it is a plain fade.
- **Launch splash:** `expo-splash-screen` (plugin in `app.config.ts`, app background colour) shows
  the native splash at launch. `src/services/native/splash.ts`, imported first in `app/_layout.tsx`,
  releases it as soon as JS starts with a 200 ms fade. Don't hold it longer: while it is held
  expo-splash-screen stops the app window drawing, and on Android that showed a black screen
  between the splash and the first screen. `providers/splash-handoff.tsx` then keeps a plain
  app-background cover on top while fonts load and the first screen mounts, and fades it out.
  Keep the fade, too: with an instant exit nothing draws until React mounts and the black comes
  back. Changing the native splash needs a native rebuild.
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
- **Order data fixes (8 December):** the driver's rating arrives as a decimal string and is shown
  as "4.8 (120)" with `rating_count`; the driver's `photo_url` replaces the initials when set;
  `ALREADY_RATED` shows "Already rated" (the order response doesn't carry the customer's rating
  yet, see `../BACKEND_TODO.md`); if a quote expired and the fresh quote costs more than the total
  the customer saw, booking stops with "Price updated" and the fares refresh instead of booking
  at the higher price (`expectedTotal` in `ordersApi.create`). Audit: `../qa-screens/API-DATA-AUDIT.md`.
- **Booking that got no answer (8 December):** each booking is saved with its `Idempotency-Key`
  until the server answers. Booking the same trip again re-sends it with the same key. Booking a
  different trip used to stop for good with "A previous booking has an unknown status"; now
  `settlePendingOrder` checks the customer's orders. If one was created since that attempt, it
  says "You already have this booking (#ORD-…)" and refreshes Orders. If none was and the attempt
  is over a minute old, it forgets it and books the new trip. Within that minute it asks the
  customer to try again shortly. The earlier request is never re-sent for a different trip, so the
  old trip can't be booked by accident.
- **Website pages (8 December):** `EXPO_PUBLIC_WEBSITE_URL` (now
  `https://www.54-252-167-25.sslip.io`) is the Ryno website. Account lists Terms of use (scroll
  icon), Privacy policy (shield), Refunds & cancellations (₹ receipt) and About Ryno (info), each
  opening `/terms`, `/privacy`, `/refunds`, `/about` on a Ryno screen (`/web-page`,
  `web-page-screen.tsx`): × and the page title on top, a thin loading bar, the page below with no
  browser address bar (kept above Android's button bar), and "Try again" / "Open in browser" if it
  fails. Android back steps back through the page's own links before closing. "Ship often? Go
  business" opens the business page (`EXPO_PUBLIC_BUSINESS_URL`) on the same screen. Links to other sites, phone
  numbers and email open outside the app. The login and onboarding checkbox reads "I agree to
  Ryno's Terms & Conditions and Privacy Policy", the two links opening the same screen
  (`use-open-legal.ts`). With no website set, the rows are hidden and the links show the app's own
  summary (`/legal`). Uses `react-native-webview` (needs a rebuild; an older build opens the page
  in the browser instead). Set the production site before release.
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
    payment. Text only; checks for new messages every 10 s on the chat screen.
    - **Since 9 December:** opening the chat marks it read up to the newest message
      (`POST /orders/{id}/chat/read` with `message_id`; before, the call had no body and the
      backend refused it with 422, so the driver never saw messages as read). The trip's Message
      button shows the number of unread driver messages (`unread_count`, checked every 20 s while
      the trip is open).
  - Help & support lists "Your requests" with status. Each opens the replies and a reply box;
    closed requests can't be answered.
  - Trip details on a delivered or failed trip: "Goods damaged or lost?" files a claim and then
    shows its status and agreed amount. Since 8 December the claim takes up to 5 photos
    (`claim-photos-field.tsx`): the system photo picker (no permission prompt) via
    `expo-image-picker`, each photo sent to `POST /uploads` (kind `CLAIM_PHOTO`) before the claim,
    and a retry doesn't upload a photo twice. **Needs a native rebuild**; an older build shows
    "Update the app to add photos" and the claim still files without them. Refund status shows
    when the order has one.
  - Offer banners count views (once per banner per app run) and taps for the CMS.
    - **Since 9 December, tapping a banner:** a banner with a coupon starts a booking with it
      applied (as before). Otherwise the banner's CMS `deep_link` is followed: an `https://` page
      opens in the in-app browser, and an app path (`ryno://wallet` or `/wallet`) opens that screen
      if it is one of Home, Orders, Account, Offers, Wallet, Add money, Support or Saved addresses
      (`features/home/banner-link.ts`). An empty or unknown link opens Offers.
  - Order history cards show the vehicle's picture from `vehicle_type_image_url` on the list
    (9 December; before, only the order detail had it).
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
  location is unknown; place search starts only at 3 characters, spaces trimmed (1–2 letters keep the
  saved/recent list unfiltered; `MIN_PLACE_QUERY_LENGTH` in `services/api/places.ts`); vehicles with no driver ETA say "No drivers nearby"; while searching the
  sheet shows only the headline "Looking for drivers", also for `NO_DRIVER_FOUND` (no "Search
  again", no countdown, no "taking longer" line: the backend re-offers the trip every 15 s until `search_expires_at`, 5 min,
  then cancels it); the progress bar under it fills from `requested_at` to `search_expires_at`,
  ticking every second; the trip card adds the drop and chips for distance, drive time
  (`estimated_duration_seconds`), the total with payment method (no breakdown) and the goods
  (`searching-trip-facts.tsx`); the Orders list and live strip say "Finding driver" for both. The app polls
  every 5 s while searching, every 30 s once no driver was found, and once more just after the
  window ends. An order Ryno cancelled that way (`cancellation.reason_code` `NO_DRIVER_FOUND`) shows
  "No driver found · You have not been charged" with "Book again" (8 December). Trip details on any
  cancelled order give the reason under the charge ("No driver accepted in time…", `cancel-reason.ts`).
  If the assigned driver cancels, the order searches again and the sheet says "Your driver cancelled.
  Finding you another driver." A failed delivery ("Can't deliver" by the driver) shows ₹0 and "You
  were not charged", since the backend takes no payment for it (13 December).
  After delivery, while payment is due, the trip card says "Parcel delivered" (and "Driver is at a drop
  stop" while unloading). The waiting timer shows hours only after the first hour.
- **Place search (13 December):** a place saved with the heart in search results now shows as saved
  (filled heart). With the Saved filter on, "No places found" says only saved places were searched and
  offers "Search all places".
- **Smaller fixes (13 December):** website pages opened inside the app hide the site's cookie banner
  (nothing is accepted, so only strictly necessary cookies apply). Trip details has a map button for
  every stop. The support chat shows its status under "Ryno Support". Home, place search, account and
  the sign-in terms box read their screen-reader labels in the chosen language (`a11y.*` keys); the
  trip-tracking screens are still English only.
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
  - Android back on the map with the details sheet open lowers the sheet first; a second press
    leaves the page (8 December).
- **Search and map restyle (5 December):**
  - Pickup and drop sit in one route box joined by a line, with "+" (add stops) outside it.
    Current location, Saved and On map are chips under the box. Results are a flat list with
    the distance from the pickup under each icon, and "Set location on map" ends the list.
  - Pickup and drop icons in lists use the map markers (green dot, dark square; `PinGlyph`).
  - The centre pin is a white circle on a thin stem with the pickup dot or drop square inside
    (no "Set pin here" label while placing it). Your location is the app's own blue dot with a
    white ring and halo (`UserLocationMarker`), the same on iPhone and Android, instead of the
    map's built-in dot. When the phone has a compass reading, a blue beam on the dot shows which
    way it points (`useDeviceHeading`, expo-location `watchHeadingAsync`); without one, just the dot.
  - The map sheet's header (pill and "Drop details") shows the same marker instead of an orange pin.
  - "Select on map" opens at street level (zoom 17.5, was 16) with the pin exactly on the blue
    dot: both use the same location fix, and the pin follows better fixes until you touch the map.
    Before, a rough first fix could leave the pin 100+ m away, which only showed when zooming in.
  - Opening, closing or dragging the sheet moves the map, the centre pin and the locate button
    with it, frame by frame. The map's padding stays fixed (framed above the pill) and the map and
    pin slide up by half the sheet's rise as a transform, driven on the UI thread by the sheet's
    position. The map never re-reports its centre, so the spot and address don't change. The
    card's corners also follow its position.
  - Details sheet: the header shows the place name and full address (in place of "Drop details /
    Who receives the goods"); there is no separate address card or "Change" button. Move the map,
    use the search bar or go back to change the spot. Contact fields sit under a "Receiver" / "Sender" heading with a "Use my number"
    toggle beside it; then the driver note, then "Save this place (optional)".
- **Locate-me button and "you to pin" line:** the round locate button is a plain white circle
  with a dark navigation arrow and the same soft shadow as the search bar (no border, no orange
  crosshair). The line from the blue dot to the pin is a straight solid line in the text colour
  (white in dark mode), not the old blue dotted line; on Android a round-capped dash pattern
  draws as dots, so it no longer uses one. The line hides while the map is being dragged and
  comes back when it settles, because a map line can't be redrawn in step with a fast drag (it
  trailed behind the pin). A zoom leaves it in place.
- **Address list is its own page again (8 December):** every entry point (Home, Add stops,
  booking, the pickup row) opens `/location-select` (`locationSearchHref`,
  `location-select-screen.tsx`): a full page with back and a centred title ("Drop location"),
  the route box, the chips, saved / recent / searched places and "Set location on map", the same
  list parts as before (`LocationSearchBody`). Picking a place replaces the page with the map
  page in confirm mode, its details form already open; "On map" / "Set location on map" replaces
  it with the pin step (a pickup opens confirm without a spot, so it starts on the pin). Because
  the list is replaced, finishing the details or going back from the map never lands on the list.
  The map page still supports `target=search` (below), but nothing opens it now.
- **Address list was a sheet on the map page (5 December, replaced 8 December):** the separate `location-select`
  screen is gone. Every entry point (Home, Add stops, booking) opens `/select-location-map` with
  `target=search` (`locationSearchHref`), which shows the list as a tall sheet over the map:
  centred title, route box, chips, saved / recent / searched places, "Set location on map".
  The page slides in from the right and back out to the right (the normal push transition,
  `transitions.push`); the list arrives at full height with it rather than rising.
  - List, the pin pill and details are steps of **one sheet** (`MorphSheet`, used by
    `SearchFlowSheet`). It stays on screen and only changes shape from its bottom edge while the
    old step's header and body fade out and the new one fades in; the map keeps its middle above
    the sheet's live top. Nothing is swapped in and out, so there is no gap or sideways slide.
  - "On map", "Set location on map" or dragging the list down shrinks it into the floating
    pill (the old pill look): side and bottom gaps open, the corners round off and the handle
    fades. The pill shows the stop's marker, the address under the pin, "Tap to confirm this
    spot" and a chevron. Tapping it checks the spot ("Checking this spot…") and grows it into the
    details form; swiping it up grows it back into the list.
  - Picking a place shrinks the list straight into the details form. Dragging details down
    shrinks it into the pill (move the pin, tap the pill to confirm again); the map's back
    button or Android back returns to the list.
  - Tapping the map's search bar while on details shrinks the sheet into its pill (place name,
    "Tap to add details", chevron; it sits above the keyboard). It stays a pill after the search
    closes (`useDetailsPill`); only tapping the pill or dragging it up grows the details back.
  - The sheet remembers each step's measured height, so a step seen before (details after the
    pill) starts growing on its first frame instead of waiting for its form to lay out. All
    sheet motion runs on the UI thread (Reanimated), not the JS thread.
  - While typing in details the sheet lifts by the keyboard's height and the form scrolls in the
    space left. Other entry points (edit address, plain pin picker) keep the draggable sheet.
- **Add stops page (6 December):** laid out like Uber's: the map fills the screen with a round
  back button at the top left, and a bottom sheet (`StopsSheet`) holds a centred "Add stops"
  title, the drop count, one grouped card (pickup, each drop, "Add a stop") joined by a line
  down the left, a ≡ drag handle inside each drop row and its remove cross outside the card, then
  the confirm button ("Select vehicle", "Done" when editing). Rows are 60 px
  (`STOP_ROW_HEIGHT`). Once every stop has details, the road route draws with the same animation
  as Trip confirmation's map (`AnimatedRoutePolyline`).
- **Choose a vehicle (6 December; route card 10 December):** laid out like Uber's ride list. At the
  top, a short white route card (`route-summary-card.tsx`) with the back arrow at its left: each stop
  is a small "Pickup · name · phone" / "Drop · name · phone" caption over the place in bold, joined by a
  dashed line that carries "+N stops" and two small pills, "Add stop" (hidden at the stop limit) and
  "Edit" (tapping a stop edits too), with a swap button on the right (`swapPickupAndDrop`, the quote
  refreshes). There is no bottom bar, so the map gets more room. The map stays behind it; `TripRouteMap` measures
  the card (`topContent`) and fits the route under it. The sheet has a left-aligned "Choose a vehicle" with
  "0.9 km · 5 min trip" on the right (it drops under the title when both don't fit) (quote `distanceKm`, the option's `tripMinutes`); rows show
  the vehicle, capacity, "4:18 AM drop-off · 5 min away" and the price, with "Best fit" under
  the price and a dark outline on the selected row. The button reads "Proceed with Tata Ace" with an
  arrow (same type as before; the vehicle is already chosen by then). It opens at the middle snap once the quote loads (it used to stay on the one-card snap).
- **Home (6 December):** top to bottom:
  - **Hero:** the orange hero, with a greeting by time of day and the first word of your name ("Good evening, Pavan", 14 medium; plain "Good evening" with no name) over "Send anything, anywhere today." (26 bold, 34 line height so the descenders aren't clipped on Android) and the truck.
  - **Booking card:** a left rail with the map's markers (green dot, dark square) joined by a line. The "Pickup" row shows the address and a chevron. Under it, a grey "Where is it going?" field with a black arrow button.
  - **Recent drops:** up to 3 rows right under the card (clock icon, name, address); one tap starts a trip to that place.
  - **Choose a vehicle:** each vehicle is its own white card (rounded 22, hairline border, soft shadow, 10 px apart). Each card has the picture (no background), the name, "Up to N kg · what it suits" and a chevron. No "N min away" on Home (it was a rough straight-line hint from `/vehicles/nearby`, polled every 30 s); the driver ETA shows once there's a quote, on Choose a vehicle and Review booking.
  - **Offers for you:** the banner carousel, under its own header.
  - **Footer:** "Proudly made / in India ♥" over the skyline, in Plus Jakarta Sans Bold 32 with normal letter spacing (was ExtraBold 44 with tight tracking, which the team found hard to like), heart 26.
- **Tab bar (6 December):** the floating pill dock is gone. The bar (`FloatingTabBar`, name kept) is now docked to the bottom edge across the full width: surface background, hairline top border, each tab an icon over its label. The active tab is drawn in the foreground colour (semibold label, a small pop on the icon); the others are muted. `useFloatingTabBarInset` still returns the bar plus home-indicator inset plus an 8 px gap, so screens and the active-rides dock keep their spacing.
- **Account (6 December):** laid out like Uber's Account, with one way into each place (no tile, row and card all going to the same screen).
  - **Top:** your name in large type with your phone in a chip, and an orange initials avatar with a pencil badge on the right. The avatar is the way into Edit profile.
  - **Tiles:** three grey tiles in a row, icon over label: Help, Wallet (black badge with the credits when there are some) and Saved (black badge with the count).
  - **Cards:** "Add/Verify your email" only until it's verified (a task, so it also opens Edit profile), and "Ship often? Go business" (the only business enquiry entry). It opens `EXPO_PUBLIC_BUSINESS_URL` (https://www.54-252-167-25.sslip.io/business, set in `.env` and `.env.development` on 8 December) in the phone's own browser, not inside the app; with the variable unset it says business enquiry is unavailable.
  - **Then:** Log out in red (`LogoutRow`) and the footer. The parts live in `account-parts.tsx`.
- **Review booking (6 December):** restyled to match the other pages.
  - **Header:** a plain back button over a large "Review booking" title.
  - **Trip card:** the vehicle (no tinted tile behind it), its capacity and "Arrives in N min"; the route as the map's green dot and dark square joined by a line, with "+N stops"; then a "View address details" row.
  - **Sections:** each card has its heading above it: "Offers" (Apply coupon row; no fare breakdown, only the total in the bottom bar, with a "Fare" card just for the loading, error and vehicle-gone states), "What are you sending?" (one card: the goods row with "Change", and under a divider a "Restricted items · 7 things we can't carry ›" line that opens the full list), and a "Read before Booking" card (heading inside the card, the rules as a small dotted list; the selected quote's `booking_notes` win, then `/config`, then the built-in list).
  - **Bottom bar:** a compact payment pill ("💵 Cash ▾", opens the payment sheet) on the left and the total with "incl. taxes" on the right. Under them, a full-width orange "Book {vehicle}" button that shows a spinner and "Booking…" while booking.
  - **Unchanged:** the logic, sheets and booking.
- **Offers (6 December):** restyled like the other pages.
  - **Header and code field:** an × button and a large "Offers" title, then one rounded code field ("Enter a promo code") with "Apply" inside it, greyed until you type, with a spinner while checking and errors under the field.
  - **List:** "Available offers" with the count.
  - **Each coupon:** a white card with the discount headline, its title and description, the code in a grey chip, the terms in small text, and an orange "Apply" pill. Once applied, the card gets a green outline, an "Applied" badge and a "Remove" pill.
  - **Removed:** the ticket notches and dashed lines.
- **Trip receipt (6 December):** a delivered trip's Trip details shows a "Payment receipt" ticket in place of the plain Total card (`order-receipt-card.tsx`).
  - **Look:** a scalloped top edge (plain page-coloured half circles, no outline; the card has no border, only its shadow), side notches and a dashed tear line before the foot.
  - **Rows:** delivered to (drop place), total (one amount, in brand orange, never a breakdown), payment method (Cash or UPI with a small icon), trip date, and invoice number from `GET /orders/:id/invoice` (falls back to the order number).
  - **Foot:** "Thank you for shipping with Ryno!" and the "Download invoice (PDF)" link.
  - Trips not yet delivered, and cancelled ones, keep the plain Total card.
- **Help (6 December):** restyled like the other pages (`support-screen.tsx`).
  - **Header:** an × button and a "Messages" pill that scrolls down to Your requests, then a large "Help" title.
  - **Select a trip:** the latest three trips as cards (vehicle, drop place, "2 Dec · 10:42 PM", "₹425 · Delivered"), with "View all" opening Orders. Opened from a trip, it shows only "This trip". Tapping a trip opens the report-issue sheet for it.
  - **Your requests:** the support tickets list in the shared white card style.
  - **A request's messages (8 December):** live over `wss://…/api/v1/ws/support/chats/{ticket id}` while the screen is open (`support-chat-socket.ts` on the shared `authed-socket.ts`: auth message within 10 s, then a snapshot that replaces the list and "message" events that are appended; internal notes skipped). It polls every 30 s only while the socket is down.
  - **Get in touch:** two-up tiles (icon, label, chevron) for Call us, Email us, WhatsApp and Help centre, each shown only when the backend gives it.
- **Live trip tracking (6 December):** restyled after Uber's trip screen (`order-tracking-screen.tsx`, `tracking-sheet-content.tsx`, `tracking-cards.tsx`).
  - **Map:** full screen, with no top bar. A round ⌄ button (back) and a "Share trip" pill float over it.
  - **Sheet:** a centred headline ("Pickup in 3 min" / "Trip requested · Finding drivers nearby") with the progress bar. Then, in order:
    - the pickup PIN in a big brand card, while the driver heads to or waits at pickup
    - a trip card ("Tata Ace details · Meet at the pickup point" with a "···" button)
    - cancelling is only in "···" (Trip details); the sheet itself has no Cancel button (8 December)
    - at a pickup or drop while the driver waits, the loading / unloading timer (`waiting-bar.tsx`, 8 December): the time waited as HH:MM:SS (HR/MIN/SEC), a bar filling up to the free limit (green, amber in the last 5 min, red once paid), and "₹6/min after free 130 min", all from the trip stop's `waiting_started_at`, `free_waiting_until` and `waiting_rate_per_minute`. Hidden when the stop has no free-until time (nothing invented)
    - "Add extra to get a faster pickup" (three quick extras, the current price, "100% goes to your driver"), only while searching
    - the driver card: initials over the vehicle picture, rating, plate large on the right, then Message, Call and "···"
    - the receiver's code card, or the stops list
  - **Trip details sheet** ("···"): the route, the PIN, the total with how you'll pay (total only), "What you're sending" (goods from the order's `items`, with quantity and weight, 8 December), Share trip status, Get help, then "Cancel trip" (red on grey, also for a "no driver found" order since 8 December) and "Close". Payment, help and cancel moved here from the main sheet.
  - **Cancel:** step one is "Cancel trip? · Why do you want to cancel?", a plain reason list ("Other" asks for a note), with "Keep my trip". Step two is a confirm: "Your driver is already on the way.", then "Yes, cancel" or "No, keep my trip".
  - **Route animation and fit:** the live route (and the Trip details map) draws a faint track with a bright orange stroke sweeping along it (`AnimatedRoutePolyline`); delivered trips keep a plain muted line. The camera fits the route almost edge to edge (about 40 m margin and 20 px side padding, instead of 1 km and 40 px) and keeps clear of the floating buttons and status bar.
  - **Other route maps:** Trip confirmation (`trip-route-map.tsx`: about 65 m margin, 28 px sides; the Pickup/Drop labels flip inward near an edge) and Add stops (`use-stops-route-map.ts`: about 55 m margin, 24 px sides) fit the same way; both already had the sweeping route.
- **Booking cancelled sheet (6 December):** `BookingCancelledSheet` on live tracking has no big red ×. The title says "Booking cancelled", the subtitle says whether it cost anything ("No charge applies" or "A ₹40 cancellation charge applies"), and a grey card lists the booking number (selectable, shortened in the middle if long) and the charge. One black "Done" button closes it.
- **Alerts (6 December):** every `showAppAlert` dialog (`AppAlertHost`) is drawn like Uber's: a white card with a left-aligned title and message, no icon, then full-width buttons stacked with the main action on top (black, or red when destructive) and Cancel underneath as a plain text button. The card fades in with a slight grow (`DIALOG_ENTER` in `@/theme/motion`), skipped when Reduce Motion is on.
- **Close buttons (6 December):** every × is the shared `CloseButton` (`@/components/ui`) in one of three sizes: `plain` (44 pt, bare ×, same as the back chevron) in screen headers (Trip details, Pay with, Offers, Help) and for row actions (remove a stop, delete a saved address, close map search); `filled` (36 pt grey circle) in bottom-sheet headers (`BookingSheet`); `clear` (20 pt grey circle with a white ×) inside the search field. The icon font has only an ×-in-a-circle, so the × is drawn (`XMarkIcon`).
- **Orders list (6 December):** past orders sit under plain day headings ("Today", "Yesterday", "2 Dec") on a timeline: the time ("5:14 / AM") and a black dot on a grey line on the left, the line joining that day's trips and stopping at the last. Each trip is a soft grey card (`bg-grouped`) with the vehicle picture (no tile behind it, as everywhere in the app), the drop place with the price on the right (no ₹0 for a free cancellation), the vehicle name, then the status as a tinted pill (green delivered, red cancelled or failed, orange live) and a white "↻ Rebook" pill on the right. An in-progress order still looking for a driver has a red "Cancel" pill there instead, opening the same cancel sheet on the Orders page; its status pill stays "Finding driver" while Ryno keeps searching (8 December). In-progress cards also show the date. Help's trip picker uses the same card without the timeline, with the date and time and a chevron. The list API sends only the vehicle name, so `useOrderVehicle` matches the catalog (`useVehicleCatalog` from `@/queries`, shared so orders doesn't import trip) by id, then by name, and falls back to the name for the bundled picture (see `../BACKEND_TODO.md`).
- **Type and shape scale (6 December), after Uber Base:** text uses only Base's sizes: 12, 14, 16 and 18 for labels and paragraphs; 20, 24, 28, 32 and 36 for headings (page titles 36); 40 for display numbers. Weights are regular, medium and semibold for text, and bold for headings and amounts (no extra-bold or black). Large cards use `rounded-3xl` (24 px), tiles `rounded-2xl`, and pills `rounded-full`. One font family (Plus Jakarta Sans) everywhere, text fields included. Orders and Help share one trip row (`OrderHistoryRow`) and one amount rule (`orderAmountLabel`: a free cancellation shows "Cancelled", never "₹0").
- **Uber-style theme (6 December):** pages are pure white (`--color-background`), with light grey fills (`surface-muted` #f3f3f3, `grouped` #f6f6f6), hairline borders (#e8e8e8) and very soft shadows. Main actions are black (`bg-inverse` + `text-inverse-foreground`, also the `Button` `brand` variant); orange is kept for brand moments only: the Home banner, map routes and pins, the PIN card, trip progress, status words and badges. Rules used everywhere:
  - Selected chips are solid black; selected option rows get a black outline; a selected list row is light grey.
  - Text links and actions ("Change", "View all", "Share", "Download invoice") are black semibold; prices are black.
  - Pages with a large title use a plain back arrow above a 36 px title (Wallet, Saved addresses, Edit profile, Review booking, Offers, Pay with). Chat and support-ticket screens keep the compact header.
  - Shop always uses the store icon; UPI is a phone on black and Cash a banknote on green, in Pay with and Wallet alike.
  - Loading uses the shimmer `Skeleton` shaped like the content (address search included), not a spinner.
- **Motion and performance (6 December):** the route sweep (`AnimatedRoutePolyline`) updates about 30 times a second, skips frames where the line doesn't move, and pauses while its screen is covered (`routePaused` from `useIsFocused`) or the app is in the background. The Orders list fades in once when orders arrive, instead of staggering each row, so rows don't split while animating.
- **E2E:** `.argent/e2e/orders-history-readonly.yaml` (Android, read-only) opens Orders, a delivered trip and its receipt, then goes back to Home. Run it with `argent e2e run orders-history-readonly`; it needs a signed-in account with a delivered past order.
- **Pay with (6 December):** tapping the payment pill on Review booking opens a full page (`/pay-with`, slides up like Offers) laid out like Uber's.
  - **Header:** an × button, then a large "Pay with" title.
  - **Payment methods:** UPI Scan and Pay (dark tile) and Cash (green tile), each with its hint. A filled check marks the current method and an empty ring the other.
  - **Choosing:** tapping one saves it (the same stored choice as before) and closes the page. Review booking reads it back when it's in front again.
  - **Note:** a line at the bottom says when you pay (see "Online payments with Easebuzz" for the
    Pay now group).
  - **Left out:** credits, vouchers and "add payment method", because the app can't pay with them.
  - **Replaced:** the old payment bottom sheet. Its storage helpers moved to `payment-mode.ts`.
- **Online payments with Easebuzz (7 December):** our own Uber-style screens drive Easebuzz's
  seamless (custom UI) flow; Easebuzz's hosted checkout is not used. Feature: `src/features/payments/`.
  - **Behind a flag:** `EXPO_PUBLIC_ONLINE_PAYMENTS` (`ONLINE_PAYMENTS_ENABLED` in `constants/env.ts`).
    Unset, it is on in dev builds and off in release builds. Since 10 December `.env` and
    `.env.development` set it to `true`, so test APKs (release builds on the test server) show Add
    money and Pay online too. When it is off, everything is as before.
    The backend (#28, #29) has checkout, top-up and paying after delivery.
  - **Pay now needs a second flag:** `EXPO_PUBLIC_PREPAID_ONLINE=true` (`PREPAID_ONLINE_ENABLED`),
    off by default, because the backend doesn't accept `payment_method: ONLINE` on a new order
    yet (`../BACKEND_TODO.md`). With it off, Pay with shows only "Pay after delivery".
  - **Pay with:** two groups, "Pay now" (Pay online now: UPI, netbanking or wallet) and "Pay after
    delivery" (UPI Scan and Pay, Cash). Pay now books with `payment_method: ONLINE` (prepaid), then
    opens Checkout over tracking. Until it's paid, tracking says "Waiting for payment" with a "Pay
    to confirm your trip" card and no tip card.
  - **After delivery:** while an order is awaiting payment, tracking shows a "Pay online" card
    (`pay-online-card.tsx`). The driver can still take cash or show the UPI QR.
  - **Wallet:** "Add money" on the credits card opens `/add-money` (presets ₹200–₹2,000 or a whole
    amount from ₹10 to ₹10,000), then Checkout for a top-up. "Pay online" is listed under Payment methods.
  - **Checkout (`/checkout`):** "Pay ₹total" (the total only, never a breakdown), then UPI (Any UPI
    app, or UPI ID with an inline name@bank field), Netbanking (popular banks as tiles, "All banks"
    with search), Wallets, and Cards ("Coming soon", disabled). The bank and wallet lists come from
    `GET /payments/easebuzz/options`. If that fails, Checkout says online payment isn't available.
    A sticky "Pay ₹X" bar sits at the bottom, with "Secured by Easebuzz".
  - **Pay:** `POST /payments` (order) or `POST /wallet/topups/online` (top-up) with an
    Idempotency-Key, then `POST /payments/{id}/easebuzz/start` with the method. The backend
    answers with one next step: open the `upi://` link (Android's UPI app chooser), wait for a
    UPI collect request, or open a bank or wallet page in the in-app browser
    (`openAuthSession`, which returns on `ryno://payments/return`).
  - **Status (`/payment-status`):** "Finish in your UPI app" / "Approve the request" (with a
    countdown) / "Confirming", then Paid, Failed ("Try another method") or "Still waiting for the
    bank" after 5 minutes. It calls `POST /payments/{id}/sync` on arrival and whenever the app comes
    back to the front, and polls `GET /payments/{id}` every 3 s. Only the server's answer counts as
    paid. When a payment settles, the order, orders list and wallet queries are refreshed.
  - **Secrets stay on the server:** the app never has the Easebuzz key, salt, hash or access key,
    and never talks to Easebuzz directly. Easebuzz's RN SDKs are not used: `react-native-easebuzz-sdk`
    is the hosted checkout, and `react-native-easebuzz-customsdk` (cards) needs the salt in the app.
  - **JS-only:** this uses `expo-web-browser` and `Linking`, so there are no new packages and it is OTA-safe.
    Cards need a WebView rebuild (for 3-D Secure) and a PCI-DSS scope check first.
- **Saved addresses (6 December):**
  - **Header:** a plain back button over a large "Saved addresses" title and a one-line hint.
  - **Sections:** places are grouped under "Favourites" (hearted) and "Saved".
  - **Each place:** a white card with a round label icon (house, briefcase, pin), the name, the address (flat number first when set) and the contact. Small heart (favourite) and ⓧ (delete, still asks first) buttons sit on the right.
  - **Footer:** a hint on how to save a place.
- **Wallet (6 December):**
  - The header reads "Wallet" (it was "Payments").
  - A dark card shows the Ryno credits balance with "Refunds and rewards land here" (credits are a separate backend payment method the app doesn't offer yet, so nothing says they're applied automatically).
  - "Payment methods" lists Cash and UPI Scan and Pay. These are information only: the method is still chosen when booking.
  - Then "Transactions", as before.
- **Orders (6 December):** laid out like Uber's Activity.
  - **List:** a big "Orders" title, then "In progress" and "Past". With nothing running, "In progress" shows a "No deliveries in progress · Book a delivery →" card that opens Home.
  - **Each order:** a card (`OrderHistoryRow`) on its day's timeline; see "Orders list" above for the layout.
  - **Trip details** (finished orders, `OrderDetails`):
    - an × button and a centred "Trip details" title
    - a still map of the route with the pickup and drop markers (`TripRoutePreview`)
    - "{vehicle} trip" with the vehicle picture, the date, the fare and a filled status chip
    - "Rebook" and "Get help" pills
    - the stops, then rows for the driver, payment (Cash/UPI and the km), the goods ("Building
      materials · What you sent", from the order's `items`) and rating (stars to rate once
      delivered; no rating row on a cancelled or failed trip)
    - the fare card
    - no trip timeline (removed 13 December at the owner's request)
    - "Help & safety" with "Get help with this trip" and the goods-claim card
  - **Unchanged:** Support still uses `OrderCard`.
- **Blue dot and locate button:** kept as they were before (blue dot with a white ring and soft
  halo; orange crosshair locate button). A redesign was tried and reverted on request.
- **Map search bar:** tapping it slides the bar to full width over the back button, which fades
  out, and a plain cross appears at its right end. The cross clears the text and closes the
  search; tapping anywhere outside the bar and its results also closes it (keyboard down, back
  button returns). With the field empty, a card under it lists "Saved" places, then "Recent"
  searches (from `useSavedAndRecentPlaces`), capped at 320 px tall and scrolling inside; tapping
  one moves the pin there, like a search result.
- **Zooming keeps the spot under the pin:** pinch and double-tap zoom around the fingers, which
  slid a different place under the pin (it looked like the pin wasn't on you). "Select on map"
  now sets Google Maps' `scrollDuringRotateOrZoomEnabled` to false (the `zoomAroundCenter` prop
  on `AppMapView`), so zoom always happens around the screen centre and the pin keeps its spot
  and address. A zoom also doesn't count as moving the map: the pin doesn't lift, and the centre
  reported afterwards is exactly the one before (the map's own hair of drift is dropped), so no
  new address lookup starts. Only a real drag (over 1.5% of the screen while zooming, 0.3%
  otherwise) moves the spot.
- **Select on map no longer re-centres in a loop:** the map padding under the pin uses a fixed
  height while placing the pin, not the measured sheet, whose height changed as the address
  loaded and moved the pin into another lookup.
- **Type scale (10 December), after Uber's Base typography:** every piece of text uses one of
  four roles, each a class in `src/global.css` that sets size and line height together:
  display (36-96), heading (`text-heading-xs` 20/28 up to `-xxl` 40/52), label (`text-label-xs`
  12/16, `-sm` 14/18, `-md` 16/22, `-lg` 18/24) for short one-line UI text, and paragraph
  (`text-paragraph-xs` 12/20 up to `-lg` 18/28) for text that can wrap. Label 14 and 16 are 2px
  taller than Base's because our font clips on Android when tighter. Sizes are the same on every
  phone (like Uber). `text-[Npx]`, `text-sm`-style sizes and `leading-*` are rejected by
  `arch:check` (`offScaleFontSize`). `utils/cn.ts` registers the names so `cn()` doesn't treat
  them as colours, and `AppTextInput` keeps one-line fields at their natural line height. The
  move snapped the few sizes off the scale to the nearest step (10/13 -> 12/14, 15/17 -> 16,
  22 -> 20, 26 -> 24, 30 -> 28). Our font and letter spacing stay; Uber Move is Uber's own font.
- **Text size limits (10 December):** text follows the phone's text size setting, bigger or
  smaller, but only between 85% and 120% of the design, so very large or very small settings
  can't break a layout. It is done once in `components/ui/app-text.tsx` (`useFontScaleLimits`,
  used by `AppText` and `AppTextInput`): growth is capped with `maxFontSizeMultiplier`, and below
  85% the app turns off React Native's scaling and sets 85% of the class's size itself (it reads
  `text-[14px]` / `text-sm` from the class list). Always use `AppText`/`AppTextInput`, never
  `Text`, so new screens get the limits. The vehicle rows on Choose a vehicle let the trip time
  wrap to two lines and shrink a long vehicle name slightly instead of cutting them off. Vehicle pictures
  there are 56×42. On phones shorter than 720 pt (iPhone SE, small Androids) the login hero is
  compact so the number card stays above the keyboard, and an orange strip covers the status bar. With large text (phone setting above 110%) the login hero is compact too, and its copy keeps its
  design size; when the keyboard opens the page scrolls so the number field sits above the terms
  footer. Icons (`Icon`) never follow the text size setting (`allowFontScaling={false}`): the icon
  library would otherwise grow them with no limit, about 3x at the largest setting.
- **Large title that moves into the bar (9 December):** every page with a back/close arrow and a
  big title uses `components/layout/large-title-header.tsx`: Review booking, Pay with, Checkout,
  Help, Refer friends, Wallet, Saved addresses, Offers, Edit profile, Add money, the Orders tab, Account (your name, beside the avatar) and
  Trip details for a past order ("Tata Ace trip", which rests below the map: it scrolls with the
  page until it reaches the bar, then moves in; there is no separate "Trip details" label).
  On a tab page with no buttons the bar is 44 pt instead of 56. A title lower in the page passes its position to `useLargeTitle(-1)`'s `titleY` from
  `onLayout`; `titleInsetLeft/Right` keep the resting title clear of an avatar or picture. The title
  rests big under the bar; as the page scrolls, the same text moves up into the bar and shrinks to
  bar size, centred between the buttons, and a hairline appears under the bar. Scrolling back
  reverses it. Pulling down past the top makes the title follow and grow a little, as on iOS. It
  runs on the UI thread from the scroll position (Reanimated), and a release half-way snaps fully
  open or closed. Use `useLargeTitle()` + `LargeTitleBar` + `LargeTitleScrollView` + `LargeTitle`
  (a spacer that holds the title's place; content side padding must be 20). Wallet, Saved
  addresses and Offers render their short lists inside the scroll view instead of a FlatList.
  Edit profile (keyboard-aware scroll) and Orders (long paged list) keep their own scroll views and
  feed `onScroll` into a shared value (no snapping there).
- **Refer friends (9 December):** Account → "Refer friends" opens `refer-friends-screen.tsx`
  (`GET /customers/me/referral`; the backend creates the code on the first call). It shows the
  reward per friend (the backend's "Per friend" line; a plain invite when there is none), your
  code (long-press to select) with **Share invite** (the system share sheet with the backend's
  `share_message`, which holds the code and link), "Earned so far" when above ₹0 (opens Wallet),
  three "How it works" steps, and the friends who used your code with their state (joined and
  waiting, "You got ₹X", or expired). Pull to refresh.
  - **At sign-up:** the name screen has "Have a referral code?", which opens an optional field
    (letters and digits, up to 16, upper-cased). The code goes as `referral_code` on the first
    `PUT /customers/me`. Sign-up never fails because of it: if the backend didn't link it
    (`REFERRAL_CODE_INVALID`, `REFERRAL_SELF`, `REFERRAL_TOO_LATE`), Home opens and an alert says
    why.
  - No separate copy button (`expo-clipboard` would need a native rebuild): the share sheet has
    the system's Copy. The share link isn't opened by the app yet, so a friend types the code.
    Checked on the iOS simulator 9 December with real data (₹100 per friend, no friends yet).
- **How it works, once (3 December):** the three steps (set pickup and drop, choose a vehicle,
  track and share the code) open as a bottom sheet over Home the first time Home is shown on the
  phone, after the location prompt if that is up. "Got it" or closing it sets `how_it_works_seen`
  in MMKV (per phone, not per account), so it never shows again; clearing app data brings it
  back. The section is no longer on Home itself (`how-it-works-sheet.tsx`).
  - **Text from the CMS (9 December):** Home loads `GET /content/how_it_works?language=en`
    (`useHowItWorksContent`, cached for an hour). When the CMS has text, the sheet shows its title
    and each step as one line with its number in the circle. When the backend has none
    (404 `CONTENT_NOT_FOUND`, as today) or the call fails, the built-in three steps stay. The sheet
    waits for the call so the text never changes while it is open. English only until the app has
    a language setting.
