function yahooSymbol(input) {
  const s = input.toUpperCase();
  if (s === "NIFTY" || s === "NIFTY50" || s === "NIFTY 50") return "^NSEI";
  if (s === "BANKNIFTY" || s === "BANK NIFTY") return "^NSEBANK";
  if (s === "SENSEX") return "^BSESN";
  if (s === "GOLD") return "GC=F";
  if (s === "SILVER") return "SI=F";
  if (/^[A-Z0-9&-]+$/.test(s) && !s.endsWith(".NS") && !s.endsWith(".BO")) return s + ".NS";
  return s;
}

const intervals = {
  "1min": ["1m", "1d"], "5min": ["5m", "5d"], "15min": ["15m", "1mo"],
  "30min": ["30m", "1mo"], "1h": ["60m", "3mo"], "4h": ["60m", "6mo"],
  "1day": ["1d", "1y"], "1week": ["1wk", "5y"], "1month": ["1mo", "10y"]
};

async function yahooHistory(requestedSymbol, interval) {
  const [period, range] = intervals[interval];
  const ticker = yahooSymbol(requestedSymbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=${range}&interval=${period}`;
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 RAMAN-market-app" } });
  if (!response.ok) throw new Error("Yahoo Finance free history feed unavailable");
  const data = await response.json();
  const result = data.chart?.result?.[0];
  if (!result) throw new Error(data.chart?.error?.description || "No historical candles returned");
  const quote = result.indicators?.quote?.[0] || {};
  const values = (result.timestamp || []).map((stamp, i) => ({
    datetime: new Date(stamp * 1000).toISOString(),
    open: quote.open?.[i] == null ? null : String(quote.open[i]),
    high: quote.high?.[i] == null ? null : String(quote.high[i]),
    low: quote.low?.[i] == null ? null : String(quote.low[i]),
    close: quote.close?.[i] == null ? null : String(quote.close[i]),
    volume: quote.volume?.[i] == null ? null : String(quote.volume[i])
  })).filter(c => c.close !== null);
  return { meta: result.meta, values, source: "Yahoo Finance (unofficial free feed)", requestedSymbol, interval, unit: result.meta?.currency || null, timestamp: result.meta?.regularMarketTime || null };
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const requestedSymbol = String(req.query.symbol || "").trim().toUpperCase();
  const metalSymbols = { GOLD: "XAU/USD", SILVER: "XAG/USD" };
  const symbol = metalSymbols[requestedSymbol] || requestedSymbol;
  const interval = String(req.query.interval || "1day");
  const allowed = new Set(Object.keys(intervals));
  if (!symbol || !/^[A-Z0-9._:/&^ -]{1,30}$/.test(symbol) || !allowed.has(interval)) return res.status(400).json({ error: "Valid symbol and interval are required" });
  if (process.env.TWELVE_DATA_API_KEY) {
    try {
      const url = new URL("https://api.twelvedata.com/time_series");
      url.searchParams.set("symbol", symbol);
      url.searchParams.set("interval", interval);
      url.searchParams.set("outputsize", "30");
      url.searchParams.set("apikey", process.env.TWELVE_DATA_API_KEY);
      const upstream = await fetch(url);
      const data = await upstream.json();
      if (upstream.ok && data.status !== "error" && Array.isArray(data.values)) {
        return res.status(200).json({ meta: data.meta, values: data.values, source: "Twelve Data", requestedSymbol, unit: requestedSymbol === "GOLD" || requestedSymbol === "SILVER" ? "USD per troy ounce" : null });
      }
    } catch {}
  }
  try {
    return res.status(200).json(await yahooHistory(requestedSymbol, interval));
  } catch (error) {
    return res.status(502).json({ error: error.message || "No free history provider is available", providers: ["Twelve Data", "Yahoo Finance unofficial free feed"] });
  }
}
