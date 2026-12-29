export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const requestedSymbol = String(req.query.symbol || "").trim().toUpperCase();
  const metalSymbols = { GOLD: "XAU/USD", SILVER: "XAG/USD" };
  const symbol = metalSymbols[requestedSymbol] || requestedSymbol;
  const interval = String(req.query.interval || "1day");
  const allowed = new Set(["1min","5min","15min","30min","1h","4h","1day","1week","1month"]);
  if (!symbol || !/^[A-Z0-9._:/-]{1,30}$/.test(symbol) || !allowed.has(interval)) return res.status(400).json({ error: "Valid symbol and interval are required" });
  if (!process.env.TWELVE_DATA_API_KEY) return res.status(503).json({ error: "Market data API key is not configured on the server." });
  const url = new URL("https://api.twelvedata.com/time_series");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("interval", interval);
  url.searchParams.set("outputsize", "30");
  url.searchParams.set("apikey", process.env.TWELVE_DATA_API_KEY);
  const upstream = await fetch(url);
  const data = await upstream.json();
  if (!upstream.ok || data.status === "error") return res.status(502).json({ error: data.message || "Historical data request failed" });
  return res.status(200).json({ meta: data.meta, values: data.values || [], source: "Twelve Data", requestedSymbol, unit: requestedSymbol === "GOLD" || requestedSymbol === "SILVER" ? "USD per troy ounce" : null });
}
