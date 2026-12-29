function yahooSymbol(input) {
  const s = input.toUpperCase();
  if (s === "NIFTY" || s === "NIFTY50" || s === "NIFTY 50") return "^NSEI";
  if (s === "BANKNIFTY" || s === "BANK NIFTY") return "^NSEBANK";
  if (s === "SENSEX") return "^BSESN";
  if (s === "GOLD") return "GC=F";
  if (s === "SILVER") return "SI=F";
  if (/^[A-Z0-9&-]+$/.test(s) && !s.startsWith("^") && !s.endsWith(".NS") && !s.endsWith(".BO")) return s + ".NS";
  return s;
}

async function yahooQuote(symbol) {
  const ticker = yahooSymbol(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=1d&interval=1m`;
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 RAMAN-market-app" } });
  if (!response.ok) throw new Error("Yahoo Finance free feed unavailable");
  const data = await response.json();
  const result = data.chart?.result?.[0];
  const price = result?.meta?.regularMarketPrice ?? result?.indicators?.quote?.[0]?.close?.filter(v => v != null).at(-1);
  if (typeof price !== "number") throw new Error(data.chart?.error?.description || "No quote returned by free feed");
  const previousClose = result.meta?.chartPreviousClose ?? result.meta?.previousClose ?? null;
  const changePercent = typeof previousClose === "number" && previousClose !== 0 ? ((price - previousClose) / previousClose) * 100 : null;
  return { symbol, price: String(price), changePercent, previousClose, source: "Yahoo Finance (unofficial free feed)", timestamp: result.meta?.regularMarketTime || null, currency: result.meta?.currency || null, delayedOrRealtime: "Provider timing may vary" };
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const symbol = String(req.query.symbol || "").trim().toUpperCase();
  if (!symbol || !/^[A-Z0-9._:/&^ -]{1,30}$/.test(symbol)) return res.status(400).json({ error: "Valid symbol is required" });
  if (process.env.TWELVE_DATA_API_KEY) {
    try {
      const url = new URL("https://api.twelvedata.com/quote");
      url.searchParams.set("symbol", symbol);
      url.searchParams.set("apikey", process.env.TWELVE_DATA_API_KEY);
      const upstream = await fetch(url);
      const data = await upstream.json();
      if (upstream.ok && data.status !== "error" && data.close) {
        return res.status(200).json({ symbol, price: String(data.close), changePercent: data.percent_change == null ? null : Number(data.percent_change), previousClose: data.previous_close || null, source: "Twelve Data", timestamp: data.datetime || null, currency: data.currency || null, delayedOrRealtime: "Provider timing may vary" });
      }
    } catch {}
  }
  try {
    return res.status(200).json(await yahooQuote(symbol));
  } catch (error) {
    return res.status(502).json({ error: error.message || "No free quote provider is available", providers: ["Twelve Data", "Yahoo Finance unofficial free feed"] });
  }
}
