# StadiumGuide AI

StadiumGuide AI is an accessibility-first fan companion built for the FIFA World Cup 2026. Powered by Google Gemini, it generates personalized step-by-step route plans inside stadiums, factoring in accessibility needs, crowd conditions, and urgency to kickoff.

## Features

- **Personalized Routing:** Provides step-free paths, optimal gates, and facility locations.
- **Multilingual Support:** Answers and routes are generated in the fan's preferred language.
- **Real-time Crowd Integration:** Supports JSON/CSV uploads to dynamically re-route fans away from congested areas.
- **Emergency Mode:** One-tap (or 'E' key shortcut) access to the fastest safe exit, bypassing standard routing logic to prioritize safety and accessibility.
- **Accessibility Polish:** Full screen-reader support with `aria-live` regions, keyboard focus states, and skip links.

## Tech Stack

- **Frontend:** React + Vite, built with CSS Modules (No Tailwind).
- **Backend:** Node.js + Express.
- **AI Integration:** Google Gemini (`gemini-3.1-flash-lite`).
- **Validation:** `express-validator` for strict schema checks.
- **Deployment:** Containerized with Docker and Nginx for Google Cloud Run.

## Local Development

### Requirements
- Node.js 20+
- `GEMINI_API_KEY` (Required for full AI routing; without it, the app runs in Mock/Stub mode).

### Setup

1. **Install Dependencies:**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

2. **Environment Variables:**
   Create a `.env` file in the `server` directory:
   ```env
   GEMINI_API_KEY="your_api_key_here"
   ```

3. **Run Locally:**
   Start the backend (runs on port 3001):
   ```bash
   cd server && npm start
   ```
   Start the frontend (runs on port 5173):
   ```bash
   cd client && npm run dev
   ```

## Production Deployment (Cloud Run)

The repository includes a multi-stage Dockerfile that builds the Vite frontend, packages the Node backend, and uses Nginx to serve static files and proxy `/api/` requests to Node.

1. **Build the container:**
   ```bash
   docker build -t stadiumguide .
   ```

2. **Test locally with Docker:**
   ```bash
   docker run -p 8080:8080 -e GEMINI_API_KEY="your_api_key_here" stadiumguide
   ```

3. **Deploy to Google Cloud Run:**
   ```bash
   gcloud run deploy stadiumguide \
     --source . \
     --port 8080 \
     --allow-unauthenticated \
     --set-secrets="GEMINI_API_KEY=your_secret_name:latest"
   ```
