# Atsibodo

Atsibodo is a personal headache diary. It runs as a web app that you add to the iPhone home screen.

You can do these things in the app:

- Log a headache with its level (Truputį, Galima gyvent, Apsivemsiu kaip skauda) and the time it started.
- Log the pills you take, with the amount and the time.
- Mark the first day of your period (menkės). The app predicts the next one.
- Keep a count of pills in Vaistinėlė. If a medicine is low, the app reminds you at 10:00.
- Answer "Ar padėjo?" 2 hours after a pill.
- See a monthly summary and a 3-month report for the doctor.

## How it works

| Part | Service | Cost |
|---|---|---|
| Web app (Next.js static export) | GitHub Pages | Free |
| Login and data | Firebase Auth and Firestore (Spark plan) | Free, no card |
| Push notifications | Firebase Cloud Messaging | Free |
| Timer that sends the pushes | Cloudflare Worker, runs every minute | Free |

The app reads and writes Firestore directly from the browser. The Firestore rules let only your account read your data. The Worker uses a Firebase service account. It sends the "Ar padėjo?" questions that are due and the daily low-stock reminder.

## Set up Firebase

1. Go to the [Firebase console](https://console.firebase.google.com) and create a project. Keep the Spark (free) plan.
2. Open Build > Authentication and turn on the Email/Password sign-in method.
3. Register in the app on the `/registracija/` page, or add your user in Authentication > Users.
4. Keep "Enable create (sign-up)" turned on in Authentication > Settings > User actions, because the app has a registration page (`/registracija/`). If you want to stop new accounts later, turn it off.
5. In Authentication > Settings > Authorized domains, add `cernius.github.io`.
6. Open Build > Firestore Database and create a database in a European location, for example `eur3`.
7. Deploy the security rules from this repo:

   ```sh
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project <project-id>
   ```

8. In Project settings > General, add a web app. Copy the configuration values into `.env.local` (see `.env.example`).
9. In Project settings > Cloud Messaging > Web Push certificates, generate a key pair. Copy the public key into `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.
10. In Project settings > Service accounts, click "Generate new private key". Keep the JSON file for the Worker setup. Do not commit it.

## Run locally

```sh
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. Push notifications work only on the deployed site, opened from the home screen.

Other commands:

- `npm test` runs the unit tests for the app and the Worker.
- `npm run lint` runs ESLint.
- `npm run build` writes the static site to `out/`.

## Deploy the web app to GitHub Pages

GitHub Pages on a free GitHub account works only for public repositories. The code has no secrets: the Firebase web configuration is public by design, and the Firestore rules protect the data.

1. Push this repo to GitHub as `Atsibodo`.
2. In the repo, open Settings > Pages and set Source to "GitHub Actions".
3. In Settings > Secrets and variables > Actions > Variables, add these variables:
   - `FIREBASE_API_KEY`
   - `FIREBASE_AUTH_DOMAIN`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_APP_ID`
   - `FIREBASE_MESSAGING_SENDER_ID`
   - `FIREBASE_VAPID_KEY`
4. Push to `main`. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes the site to `https://cernius.github.io/Atsibodo/`.

## Deploy the Worker to Cloudflare

1. Create a free account at [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. In `worker/wrangler.toml`, set `FIREBASE_PROJECT_ID` to your project ID. If the site URL is different, also change `APP_URL`.
3. Log in, add the two secrets from the service account JSON, and deploy:

   ```sh
   cd worker
   npm install
   npx wrangler login
   npx wrangler secret put FIREBASE_CLIENT_EMAIL
   npx wrangler secret put FIREBASE_PRIVATE_KEY
   npm run deploy
   ```

   For `FIREBASE_PRIVATE_KEY`, paste the whole `private_key` value, including the `-----BEGIN PRIVATE KEY-----` line.

The Worker runs every minute. Each run uses about 2 Firestore reads, so a day uses about 3,000 of the 50,000 free reads.

## Install on the iPhone

1. Open `https://cernius.github.io/Atsibodo/` in Safari and sign in.
2. Tap Share, then "Add to Home Screen".
3. Open Atsibodo from the home screen icon.
4. Go to Nustatymai and tap "Įjungti pranešimus". Allow notifications.

iPhone sends push notifications only to web apps that you open from the home screen. You need iOS 16.4 or newer.

## Data

All data lives in Firestore under `users/<your uid>`:

| Collection | Content |
|---|---|
| `headaches/<yyyy-mm-dd>` | One headache per day: level, start time, end time, note |
| `intakes/<id>` | One pill intake: medicine, amount, time, "Ar padėjo?" answer |
| `meds/<id>` | One medicine in Vaistinėlė: count, low limit, pack size |
| `periods/<start date>` | One period: start date and length |

The top-level `pushQueue` collection holds the "Ar padėjo?" questions that are waiting to be sent. The Worker deletes each one after it sends it.

To keep your own copy, use Nustatymai > Eksportuoti. The file is plain JSON, and Importuoti loads it back.
