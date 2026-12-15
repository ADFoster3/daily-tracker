# Daily tracker app: project plan

Dec 15, 2026

## Goal and design rules

A personal tracker where one screen shows the whole day and any entry takes two or three taps. It is also a portfolio project, so it should show clean full-stack work.

- **One screen, no tabs.** Every tracked thing is a row on the home screen. Tapping a row opens a small entry sheet over it, and closing the sheet returns to the same screen.
- **Fewest taps wins.** Every design choice is judged by how many taps a common entry takes. Recent and repeat entries come first.
- **Numbers on the row.** Each row shows its total and goal for today, so nothing needs opening just to check.
- **Quiet by default.** No lessons, coaching, streak guilt or social feed. Notifications only fire when food or water has gone unlogged.
- **Estimates are labelled.** Anything calculated rather than measured (calories burned, food parsed from text) is marked as an estimate the user can correct.

## Home screen

The home screen is a stack of five rows under a one-line summary: calories left today, with protein beside it.

| Row | Shows on the row | Tapping it opens | Fastest entry |
| --- | --- | --- | --- |
| Food | Calories eaten / budget; protein, fat, carbs in grams | Today's entries (meals and snacks) plus a text box and barcode button | Tap a recent or favorite item: 2 taps |
| Water | Amount / daily goal, as a fill bar | Buttons for 8, 12, 16, 24 and 32 fl oz, a custom amount, and today's entries | Tap the row's + button: 1 tap |
| Steps | Steps today and estimated calories burned | Today's step count and where it came from (phone, watch, or typed) | Automatic once the phone health app is connected |
| Workouts | Workouts today and estimated calories burned | Log a workout: type and minutes, or sets and reps; repeat last workout | Tap "repeat last": 2 taps |
| Weight | Latest weight and change over 7 days | Enter today's weight, and a graph over 7 days, 30 days, 6 months, 1 year, 5 years or lifetime | Number pad opens straight away: 1 tap + type |

The water goal, height, weight and the other profile numbers are set once on first launch. After that they are edited by long-pressing the summary line, so they never need a settings tab.

## How the estimates work

The daily calorie budget starts from resting burn (from height, weight, age and sex), and steps and workouts add to it. Height and weight alone are not enough: the standard formula also needs age and sex, so setup asks for four numbers.

**Resting burn.** The app uses the [Mifflin-St Jeor equation](https://pubmed.ncbi.nlm.nih.gov/2305711/) (1990), with weight in kg, height in cm and age in years. The app stores metric and shows pounds, feet and inches.

```latex
\text{Resting kcal/day} = 10w + 6.25h - 5a + s \qquad s = +5 \text{ (male)},\ -161 \text{ (female)}
```

**Baseline day.** Resting burn × 1.2 (the usual "sedentary" factor) gives the budget before any steps or workouts. Using the low factor keeps activity from being counted twice.

**Workouts.** Each workout type gets a MET value from the [2024 Adult Compendium of Physical Activities](https://pacompendium.com/). The app counts net calories only (MET minus 1), because resting burn is already in the baseline.

```latex
\text{Workout kcal} \approx (\text{MET} - 1) \times \text{weight (kg)} \times \text{hours}
```

**Steps.** When a phone health app or watch reports active calories, the app uses that number directly. When there are only steps, it treats them as walking time and applies the walking MET, marked as an estimate.

**Food.** Typed text such as "two eggs and a protein shake" goes to an AI model (optional; see Decisions), which splits it into items and amounts. Each item is matched against the food databases (next section), and the user confirms or swaps the match before it saves. Confirmed matches are remembered, so repeat meals skip the AI step.

**Weight changes.** When a new weight is logged, resting burn and the budget update the next day.

## Data sources and integrations

Connect to the phone's health app first: one connection can bring in steps, workouts and weigh-ins from watches and scales that already sync there. Apple Health has no web or server API; [data can only be read by a native iOS app on the phone](https://www.themomentum.ai/blog/what-you-can-and-cant-do-with-apple-healthkit-data). A web app gets around this with an iOS Shortcut that reads Apple Health and sends the numbers to the server.

| Source | Used for | Access | Catch |
| --- | --- | --- | --- |
| [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide.html) | Food search and nutrients | Free API key, 1,000 requests/hour | Keys found in public repos are deactivated: keep it in server config, never in code |
| [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-documentation/docs/Product-Opener/v3/products/get-product-by-barcode) | Barcode scans of packaged food | No key needed | Crowd-sourced; its search is less reliable than barcode lookup |
| [wger](https://wger.readthedocs.io/en/stable/) | Exercise list (names, muscle groups) | Free REST API | AGPL licence: use its data, don't copy its code |
| Apple Health (HealthKit) | Steps, workouts, active calories, weight on iPhone | An iOS Shortcuts automation posting to the API | Runs at set times, so numbers can lag by a few hours |
| [Health Connect](https://developer.android.com/health-and-fitness/health-connect/features/steps) | The same on Android | Native Android app with user permission | Built into Android 14+; a separate install on older phones |
| [Google Health API](https://developers.google.com/health/about) | Fitbit and Pixel Watch data | Google sign-in; access needs a privacy and security review | Replaced the Fitbit Web API, which was turned off in late 2026 |
| [Withings Public API](https://developer.withings.com/) | Smart scale weigh-ins | Free developer account, no contract | App review needed above 10 users. Worth adding later, since weigh-ins only reach Apple Health when the Withings app is opened |

The last two are only needed if a device does not already write into the phone's health app. Check each device before building a direct connection.

## Tech stack

Use React for the app and ASP.NET Core with Entity Framework for the server. The app is a web app installed to the Home Screen, so it needs no Mac or Apple developer account. An iOS Shortcut fills the one gap, reading Apple Health.

*Diagram: A web app plus one Shortcut: no Mac and no Apple fee (app architecture · phone app, server, outside services)*

Only the server talks to the food databases, so API keys never ship to the phone. The same server sends reminders by web push.

- **Web app:** React + TypeScript, set up to install to the Home Screen (a web app manifest plus a service worker). Entries save on the phone first and sync in the background, so logging never waits on the server. Barcode scanning uses the phone camera through a browser barcode library.
- **Health sync:** an iOS Shortcuts automation that runs after your usual weigh-in and before bed, plus a Sync button on the Steps and Weight rows that starts the same Shortcut through its link. Each run does Find Health Samples (steps, workouts, active energy, weight), then Get Contents of URL to POST them to the API with a personal token.
- **Server:** ASP.NET Core Web API, Entity Framework Core with PostgreSQL, ASP.NET Core Identity for email sign-in, web push for reminders.
- **Hosting:** one Render free web service (Docker) serves both the API and the built web app; the database is on Neon's free tier.
- **Repo:** one GitHub repo with web and server folders, secrets in local config files that git ignores. The Shortcut is shared as a link in the README.

## Data model

Seven tables cover the first version. Every log table carries a date and a source field (typed, phone, watch, scale), so imported numbers can be told apart from typed ones and never counted twice.

| Table | Key fields | Notes |
| --- | --- | --- |
| Profile | height\_cm, birth\_date, sex, water\_goal\_ml, protein\_goal\_g, units (US or metric) | One row per user; accounts handled by ASP.NET Core Identity |
| Food | name, brand, serving\_grams, kcal, protein\_g, fat\_g, carbs\_g, portions, favorite | Each person's own list. The id says where it came from (USDA or typed in). A saved copy, so repeat foods need no API call |
| FoodEntry | date, meal (breakfast, lunch, dinner, snack), food\_id, quantity, unit, kcal, protein\_g, fat\_g, carbs\_g, source | Any meal at any time of day. Numbers are stored as logged, so history stays fixed if a food is corrected |
| WaterEntry | date, amount\_ml, source |  |
| WeightEntry | date, weight\_kg, source | Feeds the weight graph and resting burn |
| Workout | date, exercise, minutes, sets, reps, load\_kg, met, kcal\_est, source | Sets and reps optional; kcal\_est stored so history stays fixed if formulas change |
| DailySteps | date, steps, active\_kcal, source | One row per day, updated as the phone syncs |

Daily totals are computed from these tables, not stored, so editing an entry always fixes the totals.

## Notifications

Notifications only fire when something is missing, and each one is cancelled the moment the user logs.

- **Food:** if nothing is logged by a set time after each usual mealtime (for example, 2 pm for lunch), send one reminder. No repeat for that meal.
- **Water:** if intake is well behind the goal's pace by mid-afternoon, send one reminder.
- **Workouts:** off by default. The user can turn on a reminder for chosen days.
- **Quiet hours:** nothing before or after the user's set waking hours.

The server checks each user's log on a schedule and sends a web push only when something is missing. On iPhone this works once the app is on the Home Screen and the user has tapped a button to allow notifications.

## Build order

Build in six milestones, each one usable on its own. Give a coding agent one milestone at a time, and read every change before accepting it.

1. **Skeleton.** API project, database, and the app showing five empty rows. Email sign-in, and a setup screen that saves the profile. *Done when:* the app runs on your phone and reads its profile back from the server.
2. **Water and weight.** The two simplest rows, end to end, including the weight graph. *Done when:* entries survive closing the app, and the graph draws a week of test data.
3. **Food, manual.** USDA search, a food entry sheet, recents and favorites, macros on the row. *Done when:* re-logging yesterday's breakfast takes two taps.

   Right after it: adding and fixing food, water and weight for past days. Future days are never allowed.
4. **Estimates.** Resting burn, the daily budget, and workouts with MET values. *Done when:* the summary line shows calories left, and the numbers match a hand calculation.
5. **Health sync.** Build the health Shortcut and the API endpoint it posts steps, workouts and weight to. *Done when:* after the Shortcut's next run, a walk recorded by the phone appears on the Steps row without typing.
6. **Smart entry and reminders.** Barcode scanning and web-push reminders, plus typed-meal parsing if you add Gemini. *Done when:* scanning a protein bar logs it in one step, and a skipped lunch triggers exactly one reminder.

After milestone 6: a direct Withings connection so weigh-ins arrive without opening the Withings app, then automated tests and a README with screenshots for the portfolio.

## Decisions

The app is a web app added to the iPhone Home Screen, so it needs no Mac, no Apple fee and no App Store, and costs $0 to run. Anyone with an account can use it by opening a link.

| Decision | Choice | Why, and the catch |
| --- | --- | --- |
| App type | A React web app added to the Home Screen | A native iPhone build without the $99 program [has to be compiled on a Mac](https://docs.expo.dev/develop/development-builds/introduction/). Catch: a web app cannot read Apple Health directly |
| Health data | An iOS Shortcuts automation reads Apple Health and sends it to the API | Shortcuts can [read health samples](https://forum.intervals.icu/t/getting-wellness-data-from-your-apple-watch-via-apple-shortcuts/86164) and [post them to a web API](https://support.apple.com/guide/shortcuts/apd58d46713f/ios). Catch: it runs at set times, not instantly |
| Reminders | Web push from the server | iPhones [support push for Home Screen web apps](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) since iOS 16.4. The server checks what is unlogged and sends the reminder |
| Sign-in | Email and password with ASP.NET Core Identity | Free; each person has their own account |
| AI for typed meals | Deferred, not ruled out: start without it | Older iPhones [can't run Apple's on-device model](https://support.apple.com/en-gb/guide/iphone/aside/iph275f4d617/26/ios/26), and a cloud model needs separate API access. Until then: search, recents and favorites |
| API hosting | Render free web service, deployed with Docker; it also serves the web app | Sleeps after 15 minutes idle, so the first load takes about a minute |
| Database | Neon free PostgreSQL (1 GB) | Render's own free database expires; Neon's does not |
| Scale and watch | Withings scale and Apple Watch write to Apple Health; the Shortcut picks it up | Withings only pushes weigh-ins to Apple Health when its app is opened |

## Open questions

- [ ] Test the Sync button: after the Shortcut finishes, does iOS return to the Home Screen app or open the page in Safari?
- [ ] AI for typed meals, when you come back to it: Gemini's free tier from the server, or a native app on a newer iPhone using Apple's on-device model.

## Sources

- [FoodData Central API guide](https://fdc.nal.usda.gov/api-guide.html) and [key signup](https://fdc.nal.usda.gov/api-key-signup)
- [Open Food Facts API: get product by barcode](https://openfoodfacts.github.io/openfoodfacts-documentation/docs/Product-Opener/v3/products/get-product-by-barcode)
- [wger documentation](https://wger.readthedocs.io/en/stable/)
- [Health Connect: track steps](https://developer.android.com/health-and-fitness/health-connect/features/steps)
- [About the Google Health API](https://developers.google.com/health/about)
- [Withings developer portal](https://developer.withings.com/)
- [What you can and can't do with Apple HealthKit data (Momentum)](https://www.themomentum.ai/blog/what-you-can-and-cant-do-with-apple-healthkit-data)
- [Mifflin et al., 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/)
- [2024 Compendium of Physical Activities](https://pacompendium.com/)
- [react-native-health-connect](https://github.com/matinzd/react-native-health-connect)

* [Apple Developer Program explained: free vs paid (Expo, Nov 2026)](https://expo.dev/blog/apple-developer-program-explained-free-vs-paid)
* [expo-ai documentation](https://docs.expo.dev/versions/unversioned/sdk/ai/)
* [Why Claude API usage is billed separately (Claude Help Center)](https://support.claude.com/en/articles/9876003)
* [Deploying a .NET 8 API free on Render](https://dev.to/maverickblaze/i-deployed-a-net-8-url-shortener-for-free-heres-every-problem-i-hit-44i0)
* [Free PostgreSQL hosting compared (Aug 2026)](https://www.itechguides.com/8-best-free-postgresql-hosting-services-updated-august-2026/)
* [Withings: Health Mate not syncing weight to Apple Health](https://support.withings.com/hc/en-us/community/posts/5967798711185-Health-Mate-not-syncing-weight-data-to-Health)

- [Web Push for Web Apps on iOS and iPadOS (WebKit)](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [Request your first API in Shortcuts (Apple)](https://support.apple.com/guide/shortcuts/apd58d46713f/ios)
- [Getting Apple Health data out with Shortcuts (intervals.icu forum)](https://forum.intervals.icu/t/getting-wellness-data-from-your-apple-watch-via-apple-shortcuts/86164)
- [Models that support Apple Intelligence (Apple)](https://support.apple.com/en-gb/guide/iphone/aside/iph275f4d617/26/ios/26)
- [Expo: development builds](https://docs.expo.dev/develop/development-builds/introduction/)
