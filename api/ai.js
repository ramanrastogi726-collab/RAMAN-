export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Gemini API key is not configured on the server." });
  const prompt = String(req.body?.prompt || "").trim().slice(0, 5000);
  if (!prompt) return res.status(400).json({ error: "Analysis prompt is required" });
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: "You are RAMAN AI market research assistant. Explain data cautiously, never guarantee returns, and clearly say when inputs are missing. Do not present advice as certainty. User request: " + prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 700 } })
  });
  const data = await upstream.json();
  if (!upstream.ok) return res.status(502).json({ error: data.error?.message || "Gemini request failed" });
  const answer = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n") || "No analysis returned.";
  return res.status(200).json({ answer, model, source: "Gemini" });
}
