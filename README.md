# Pin Studio (Render)

One Node web service: serves the page (public/index.html) and a small /api/generate proxy that keeps your Anthropic API key private.

## Deploy
1. Create a GitHub repo and push these files (server.js, package.json, public/, README.md).
2. render.com > New > Web Service > pick the repo.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`. Instance type: Free.
4. Environment > add `ANTHROPIC_API_KEY` = your key from console.anthropic.com.
   Optional: `ANTHROPIC_MODEL` (default claude-sonnet-5-5), `HOURLY_LIMIT_PER_IP` (default 20).
5. Deploy. Your link will be https://<name>.onrender.com

## Notes
- Every AI click spends your Anthropic credits. The per-IP hourly limit helps; also set a spend limit in the Anthropic console.
- Free Render web services sleep when idle, so the first visit can take ~30 seconds.
- Test locally: `npm install && ANTHROPIC_API_KEY=sk-... npm start`, then open http://localhost:3000
