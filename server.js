const express = require("express");
const path = require("path");
const app = express();
const GKEY = process.env.GEMINI_API_KEY;
const GMODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const AKEY = process.env.ANTHROPIC_API_KEY;
const AMODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const IMG_BASE = process.env.IMAGE_BASE || "https://image.pollinations.ai/prompt";
const IMG_MODEL = process.env.IMAGE_MODEL || "flux";
const IMG_KEY = process.env.IMAGE_API_KEY || "";
const TEXT_LIMIT = +process.env.TEXT_LIMIT_PER_HOUR || 40;
const IMG_LIMIT = +process.env.IMAGE_LIMIT_PER_HOUR || 60;

app.set("trust proxy", 1);
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const hits = new Map();
setInterval(() => hits.clear(), 3600 * 1000).unref();
const over = (ip, kind, max) => { const k = kind + ip, n = (hits.get(k) || 0) + 1; hits.set(k, n); return n > max; };
const s = (v, n = 300) => String(v || "").replace(/[\r\n]+/g, " ").slice(0, n);

async function llm(prompt) {
  let text;
  if (GKEY) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent`, {
      method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": GKEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: "Respond with only valid JSON." }] }, contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", maxOutputTokens: 2000 } }),
    });
    if (!r.ok) throw new Error("llm " + r.status);
    const d = await r.json();
    text = (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  } else if (AKEY) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "content-type": "application/json", "x-api-key": AKEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: AMODEL, max_tokens: 1000, system: "Respond with only valid JSON. No markdown fences.", messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) throw new Error("llm " + r.status);
    const d = await r.json();
    text = (d.content || []).map((p) => p.text || "").join("");
  } else throw new Error("no key");
  return JSON.parse(text.replace(/```json|```/g, "").trim());
}

const PROMPTS = {
  scenes: (b) => `You are a product-photography art director. Products: "${s(b.product)}". Mood/vibe: "${s(b.mood)}". Suggest ${Math.min(+b.n || 3, 4)} different background scene ideas for Pinterest pin images (max 14 words each): surfaces, props, lighting, setting. No people, no text. Return ONLY JSON {"scenes":["..."]}`,
  seo: (b) => `You are a Pinterest SEO copywriter. Seed keyword: "${s(b.keyword)}". Product: "${s(b.product)}". Mood: "${s(b.mood)}". Return ONLY JSON {"titles":["3 title variations, max 90 chars each, keyword near the start"],"description":"150-300 chars, natural keyword use, ends with a call to action, no hashtags","alt":"max 120 chars, literal description of the image for accessibility"}`,
  overlay: (b) => `Write overlay text for a Pinterest pin. Keyword: "${s(b.keyword)}". Product: "${s(b.product)}". Return ONLY JSON {"headline":"max 6 words, scroll-stopping","sub":"max 8 words"}`,
};

app.post("/api/text", async (req, res) => {
  if (over(req.ip, "t", TEXT_LIMIT)) return res.status(429).json({ error: "limit" });
  const p = PROMPTS[req.body?.task];
  if (!p) return res.status(400).json({ error: "bad task" });
  try { res.json(await llm(p(req.body))); } catch (e) { res.status(502).json({ error: "failed" }); }
});

app.get("/api/image", async (req, res) => {
  if (over(req.ip, "i", IMG_LIMIT)) return res.status(429).end();
  const prompt = s(req.query.prompt, 600);
  const cl = (v, d) => Math.min(1280, Math.max(256, parseInt(v) || d));
  const w = cl(req.query.w, 768), h = cl(req.query.h, 1152), seed = parseInt(req.query.seed) || 1;
  if (!prompt) return res.status(400).end();
  try {
    const url = `${IMG_BASE}/${encodeURIComponent(prompt)}?width=${w}&height=${h}&seed=${seed}&model=${IMG_MODEL}&nologo=true`;
    const r = await fetch(url, { headers: IMG_KEY ? { Authorization: "Bearer " + IMG_KEY } : {} });
    if (!r.ok) return res.status(502).end();
    res.set("Content-Type", r.headers.get("content-type") || "image/jpeg");
    res.set("Cache-Control", "private, max-age=86400");
    res.send(Buffer.from(await r.arrayBuffer()));
  } catch (e) { res.status(502).end(); }
});

app.listen(process.env.PORT || 3000, () => console.log("Pin Studio v1 running"));
