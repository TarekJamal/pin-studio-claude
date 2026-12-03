const express = require("express");
const path = require("path");
const app = express();
const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const LIMIT = +process.env.HOURLY_LIMIT_PER_IP || 20;
app.set("trust proxy", 1);
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const hits = new Map(); // simple per-IP rate limit to protect your API credits
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

app.post("/api/generate", async (req, res) => {
  if (!KEY) return res.status(500).json({ error: "ANTHROPIC_API_KEY not set" });
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);
  if (n > LIMIT) return res.status(429).json({ error: "Hourly limit reached" });
  const prompt = String(req.body?.prompt || "").slice(0, 4000);
  if (!prompt) return res.status(400).json({ error: "Missing prompt" });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        system: "Respond with only valid JSON. No preamble, no markdown fences.",
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!r.ok) return res.status(502).json({ error: "Upstream error " + r.status });
    const data = await r.json();
    const text = (data.content || []).map((c) => c.text || "").join("").replace(/```json|```/g, "").trim();
    res.json(JSON.parse(text));
  } catch (e) {
    res.status(502).json({ error: "Generation failed" });
  }
});

app.listen(process.env.PORT || 3000, () => console.log("Pin Studio running"));
