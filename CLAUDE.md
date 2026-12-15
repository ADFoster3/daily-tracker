# Daily Tracker

A personal calorie, water, workout and weight tracker, built as a portfolio project.
The full plan (screens, estimates, data model, build order) is here: @docs/PLAN.md

## Product rules
- One screen, no tabs. Rows: Food, Water, Steps, Workouts, Weight. Tapping a row opens a small entry sheet over the home screen.
- Fewest taps wins. Recent entries and favorites come first in every entry sheet.
- Each row shows today's total and goal, so nothing needs opening just to check.
- Anything estimated (calories burned, matched foods) is labelled as an estimate and can be corrected.

## Stack
- `web/`: React + TypeScript, built as a web app that installs to the iPhone Home Screen (web app manifest + service worker). Entries save on the phone first and sync to the server in the background.
- `server/`: ASP.NET Core Web API, Entity Framework Core with PostgreSQL, ASP.NET Core Identity for email and password sign-in, web push for reminders.
- Hosting: one Render free web service (Docker) serves both the API and the built web app. Database: Neon free PostgreSQL.
- Health data comes from an iOS Shortcut that posts steps, workouts, active energy and weight to the API with a personal token.
- Food data: USDA FoodData Central (search) and Open Food Facts (barcodes), called only from the server.
- Store metric units in the database; show US units (lb, ft/in, fl oz) in the app.

## Secrets
- Never put API keys, connection strings or tokens in code, and never commit them.
- Locally: `dotnet user-secrets` for the server. On Render: environment variables.

## How we work
- Build one milestone at a time, in the order in docs/PLAN.md.
- Before writing code for a milestone, propose a short plan (files, endpoints, tables) and wait for my OK.
- Keep each change small. After each change, explain what you did and why in plain language. I'm refreshing my skills and need to understand every line.
- Write unit tests for calculation logic (resting burn, workout calories, daily totals).
- Run the build and the tests before calling a step done.
- Commit after each working step with a clear message.
- If a library or API detail might have changed, check its current docs before using it.

## Commands
Run these from the repo root, each server in its own terminal.

- Server: `dotnet run --project server/DailyTracker.Api` (http://localhost:5037)
- Web app, first time only: `npm install --prefix web`
- Web app: `npm run dev --prefix web` (http://localhost:5173)
- Server build: `dotnet build`
- Server tests: `dotnet test`
- Web tests: `npm test --prefix web`
- Web type check and build: `npm run build --prefix web`
- Web lint: `npm run lint --prefix web`
- Build everything: `npm run build`

Database (Neon). The server reads `DATABASE_URL` from `.env.local`, which git ignores.

- Write `.env.local` again: `neon env pull`
- First time on a new computer: `dotnet tool restore`
- After changing a table, describe the change: `dotnet ef migrations add <Name> --project server/DailyTracker.Api --output-dir Data/Migrations`
- Then apply it to the branch `.env.local` points at: `dotnet ef database update --project server/DailyTracker.Api`
- Local development uses the `dev` branch. Switch with `neon checkout dev` or `neon checkout production`, which also rewrites `.env.local`.
- Try every table change on `dev` first. To apply it to production: `neon checkout production`, run the `database update` command above, then `neon checkout dev`.

Food search uses a free USDA key (https://fdc.nal.usda.gov/api-key-signup), saved once per computer:

- `dotnet user-secrets set "Usda:ApiKey" "<key>" --project server/DailyTracker.Api`

Deployment: Render builds the `Dockerfile` each time `main` is pushed. Table changes are not automatic: apply them to production before pushing code that needs them.

- `DATABASE_URL` (environment variable on Render): the pooled address of Neon's `production` branch.
- `Usda__ApiKey` (environment variable on Render): the USDA key.
- `Registration__Open` (environment variable on Render): `true` lets anyone create an account. Leave it `false` except while adding someone.
