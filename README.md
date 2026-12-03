# Pin Studio v1 (no database)

Express service: serves public/index.html and two relays (/api/text, /api/image). No accounts, no database. History lives in each visitor's browser (IndexedDB, 24 hours).

## Deploy on Render
1. Push these files to a GitHub repo.
2. render.com > New > Web Service > pick the repo. Runtime Node, Build `npm install`, Start `npm start`, Free instance.
3. Environment variables:
   - `GEMINI_API_KEY` (free key from aistudio.google.com) for text. Or `ANTHROPIC_API_KEY`.
   - Optional: `GEMINI_MODEL`, `TEXT_LIMIT_PER_HOUR` (40), `IMAGE_LIMIT_PER_HOUR` (60 per visitor).
   - Images use Pollinations (keyless). If its endpoint or model changes, set `IMAGE_BASE`, `IMAGE_MODEL`, `IMAGE_API_KEY`.
4. Deploy. If the AI background fails, the app falls back to a gradient so pins still work.

## Local test
npm install && GEMINI_API_KEY=your_key npm start  (open http://localhost:3000)
