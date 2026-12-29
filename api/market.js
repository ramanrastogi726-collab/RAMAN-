export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const symbol = String(req.query.symbol || "").trim().toUpperCase();
  if (!symbol || !/^[A-Z0-9._:/-]{1,30}$/.test(symbol)) return res.status(400).json({ error: "Valid symbol is required" });
  if (!process.env.TWELVE_DATA_API_KEY) return res.status(503).json({ error: "Market data API key is not configured on the server." });
  const url = new URL("https://api.twelvedata.com/price");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("apikey", process.env.TWELVE_DATA_API_KEY);
  const upstream = await fetch(url);
  const data = await upstream.json();
  if (!upstream.ok || data.status === "error") return res.status(502).json({ error: data.message || "Market provider request failed" });
  return res.status(200).json({ symbol, price: data.price, source: "Twelve Data" });
}
