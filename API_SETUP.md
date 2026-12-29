# RAMAN AI TRADE API setup

The app uses server-side Vercel Functions so provider keys are not bundled into the Android APK.

## Required server environment variables

- TWELVE_DATA_API_KEY — from https://twelvedata.com
- GEMINI_API_KEY — from https://aistudio.google.com/app/apikey
- GEMINI_MODEL — optional; defaults to gemini-2.5-flash

Add these under Vercel Project → Settings → Environment Variables, then redeploy.

## API routes

- GET /api/market?symbol=AAPL
- GET /api/history?symbol=AAPL&interval=1day
- POST /api/ai with JSON body {"prompt":"..."}.

## Important data licensing

Twelve Data's free Basic tier is for personal/internal use and trial symbols for international exchanges. India exchange data is listed as EOD/delayed and requires an eligible paid plan. If this app is distributed to other users or displays data publicly, obtain the appropriate commercial data license. Do not assume a free personal key permits public display.

The app must show provider timestamps and market delays. Never use placeholder prices as live quotes.
