<div align="center">

# InterviewIQ

**Practice realistic HR and technical interviews. Get question-level feedback, scores, and a report you can keep.**

[![CI](https://github.com/sumitsharma437/InterviewIQ/actions/workflows/ci.yml/badge.svg)](https://github.com/sumitsharma437/InterviewIQ/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47a248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Firebase Auth](https://img.shields.io/badge/Auth-Firebase-ffca28?logo=firebase&logoColor=black)](https://firebase.google.com/docs/auth)

</div>

## Product preview

Screenshots below were captured from the running local application; they show the current UI, not mockups.

<p align="center">
  <img src="./docs/screenshots/home.png" alt="InterviewIQ landing page" width="49%">
  <img src="./docs/screenshots/sign-in.png" alt="InterviewIQ Google sign-in page" width="49%">
</p>

## What it does

- Builds a five-question mock interview from a selected role, experience, and HR or technical mode.
- Accepts typed answers and browser speech recognition where supported; browser speech synthesis reads questions and feedback.
- Optionally extracts text from a PDF resume and uses it as interview context.
- Evaluates answers for confidence, communication, and correctness and saves question-level feedback.
- Shows a score chart and downloadable PDF report; signed-in users can revisit interview history.
- Includes free credits and paid credit packs through Razorpay.

AI-generated questions and scores are practice guidance, not a hiring decision or a guarantee of interview performance. Speech recognition depends on browser support and permission; typed answers remain available.

## Architecture

```mermaid
flowchart LR
    Candidate[Candidate browser]
    Web[React + Vite client]
    Firebase[Firebase Authentication]
    API[Express API]
    Mongo[(MongoDB)]
    AI[OpenRouter chat completions]
    Pay[Razorpay Checkout]

    Candidate --> Web
    Web -->|Google sign-in| Firebase
    Firebase -->|Firebase ID token| Web
    Web -->|ID token; HttpOnly session cookie| API
    API -->|Verify ID token with Firebase Admin| Firebase
    API <--> Mongo
    API -->|Resume analysis and interview evaluation| AI
    Web -->|Checkout| Pay
    Pay -->|Signed order/payment response| Web
    Web -->|Verify signature| API
```

In the deployed single-origin setup, Express serves the built Vite client and the `/api` endpoints. The API verifies Firebase ID tokens before issuing its own short-lived, HTTP-only session cookie. Razorpay credit fulfillment updates the payment record and user balance in a MongoDB transaction.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 4, Redux Toolkit, React Router |
| Interview experience | Browser Speech APIs, Motion, Recharts |
| Reports | jsPDF, jsPDF-AutoTable |
| Backend | Node.js 22+, Express 5, Mongoose 9 |
| Identity | Firebase Authentication and Firebase Admin |
| AI | OpenRouter API |
| Payments | Razorpay |
| Quality | ESLint, Node test runner, GitHub Actions |

## Repository layout

```text
client/       React application, assets, lint/build configuration
server/       Express API, controllers, models, services, tests
docs/         Real UI screenshots
.github/      CI workflow and Dependabot configuration
```

## Run locally

### Prerequisites

- Node.js 22 or newer and npm.
- MongoDB (Atlas or a local replica set; payment fulfillment uses transactions).
- Firebase project with Google sign-in enabled.
- OpenRouter key for resume analysis and AI interviews.
- Razorpay test credentials to exercise paid plans.

### Install and configure

```powershell
cd client
npm ci
Copy-Item .env.example .env

cd ..\server
npm ci
Copy-Item .env.example .env
```

Fill in the client Firebase web-app values in `client/.env`. They are public browser configuration, not service-account credentials. Put server secrets and provider credentials only in `server/.env` or a secret manager. For Firebase Admin, use Application Default Credentials locally or provide `FIREBASE_SERVICE_ACCOUNT_JSON` through a secure environment variable.

### Start development servers

In one terminal:

```powershell
cd server
npm run dev
```

In another terminal:

```powershell
cd client
npm run dev
```

The Vite development server proxies `/api` to `http://localhost:8000`. The API refuses to start without `MONGODB_URL` and a `JWT_SECRET` of at least 32 characters. To generate a suitable secret:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

## Environment configuration

Copy the templates; never copy real environment files into source control.

### Client (`client/.env`)

| Variable | Purpose |
| --- | --- |
| `VITE_SERVER_URL` | Optional API origin. Leave empty for same-origin/AWS deployments and local Vite proxying. |
| `VITE_FIREBASE_APIKEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Firebase web-app configuration. Restrict the Firebase API key to the intended web domains. |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay key ID used by Checkout. |
| `VITE_DEMO_AUTH_ENABLED` | Build-time UI switch. Enable only for a non-production demo build. |

### Server (`server/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; defaults to `8000` and respects the hosting platform's port. |
| `NODE_ENV` | Set to `production` in production. Demo auth is always rejected in production. |
| `MONGODB_URL` | MongoDB connection string. Protect credentials embedded in this URL. |
| `JWT_SECRET` | Random server-only secret, minimum 32 characters. |
| `CLIENT_ORIGINS` | Comma-separated exact browser origins allowed to make credentialed requests. Required in production; development additionally permits loopback origins. |
| `FIREBASE_PROJECT_ID` | Firebase project ID used by Firebase Admin token verification. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Optional service-account JSON supplied securely; otherwise Application Default Credentials are used. |
| `OPENROUTER_API_KEY` | Server-only API key for resume analysis and interview generation/evaluation. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Server credentials for creating and verifying paid orders. |
| `DEMO_AUTH_ENABLED` | Optional. Must be exactly `true`, and `NODE_ENV` must not be `production`, to enable the shared demo account. |
| `COOKIE_SAME_SITE` | Optional cookie mode; defaults to `lax`. Use `none` only for a separately hosted frontend over HTTPS. |

For a separate frontend/API origin, set `VITE_SERVER_URL` and the API's exact `CLIENT_ORIGINS`. Cross-site cookies require HTTPS and `COOKIE_SAME_SITE=none`; prefer hosting the client and API on the same site when possible.

## API

All endpoints are under `/api`. Protected routes use the HTTP-only session cookie. JSON error responses use a `message` field.

| Method | Path | Auth | Request |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Liveness response. |
| `POST` | `/auth/google` | No | `{ "idToken": "<Firebase Google ID token>" }` |
| `POST` | `/auth/demo` | No | Empty JSON body; works only when demo auth is enabled outside production. |
| `POST` | `/auth/logout` | No | Empty JSON body; clears the session cookie. |
| `GET` | `/user/current-user` | Yes | Returns the signed-in user's public profile and credits. |
| `POST` | `/interview/resume` | Yes | Multipart form field `resume`; PDF only, 5 MB maximum and 20 pages maximum. |
| `POST` | `/interview/generate-questions` | Yes | `{ role, experience, mode, resumeText?, projects?, skills? }`; costs 50 credits. |
| `POST` | `/interview/submit-answer` | Yes | `{ interviewId, questionIndex, answer, timeTaken }` |
| `POST` | `/interview/finish` | Yes | `{ interviewId }`; all questions must be submitted. |
| `GET` | `/interview/get-interview` | Yes | Current user's latest interview history (up to 100). |
| `GET` | `/interview/report/:id` | Yes | Report for an interview owned by the current user. |
| `POST` | `/payment/order` | Yes | `{ "planId": "basic" \| "pro" }`; amount and credit allocation are server-controlled. |
| `POST` | `/payment/verify` | Yes | Razorpay's `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`. |

Paid plans currently cost ₹100 for 150 credits (`basic`) and ₹500 for 650 credits (`pro`). Keep the client display and server catalog aligned when changing plans.

## Quality checks

```sh
cd client
npm ci
npm run lint
npm run build

cd ../server
npm ci
npm run lint
npm test
```

The server tests cover authentication token handling, payment plan/signature validation, and the health/CORS behavior without requiring external credentials. GitHub Actions runs the client lint/build and server lint/tests on pushes and pull requests.

## Deployment notes

- Build the client with `npm ci && npm run build` in `client/`; deploy `client/dist` alongside `server/`.
- Start the API with `npm start`. It serves `client/dist` and the API from the same Express process and listens on `PORT`.
- Set production environment variables in the hosting platform's secret/configuration store. Configure exact `CLIENT_ORIGINS`, HTTPS, Firebase Admin credentials, and Razorpay live keys before accepting real payments.
- Use a transaction-capable MongoDB deployment (for example, a replica set or Atlas) for payment fulfillment.
- The server uses process-local rate-limit counters. For a horizontally scaled deployment, enforce shared/distributed API limits at the gateway or load balancer as well.

## Project policies

See [CONTRIBUTING.md](./CONTRIBUTING.md) for change and test expectations and [SECURITY.md](./SECURITY.md) for vulnerability reporting and deployment requirements.
