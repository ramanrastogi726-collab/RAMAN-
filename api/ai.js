export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Gemini API key is not configured on the server." });
  const prompt = String(req.body?.prompt || "").trim().slice(0, 12000);
  if (!prompt) return res.status(400).json({ error: "Analysis prompt is required" });
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: "You are RAMAN, an evidence-first Indian market research assistant. Respond in simple Hindi unless the user asks otherwise. Never guarantee correctness or returns. Separate verified facts from interpretation and uncertainty. Never invent live prices, dates, news, indicators, volume, support/resistance, targets or stop-loss. If the prompt contains only a single quote, explicitly say that trend and technical levels cannot be established from one price point. Explain what additional data is needed (OHLC candles, timeframe, volume, benchmark, and timestamp). Give balanced bullish/bearish/neutral scenarios only when supported, mention risks and data freshness, and do not issue a definitive personal investment instruction. User request: " + prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1200 } })
  });
  const data = await upstream.json();
  if (!upstream.ok) return res.status(502).json({ error: data.error?.message || "Gemini request failed" });
  const answer = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n") || "No analysis returned.";
  return res.status(200).json({ answer, model, source: "Gemini" });
}
