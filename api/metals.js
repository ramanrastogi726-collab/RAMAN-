const TWELVE_DATA_BASE = "https://api.twelvedata.com";
const YAHOO_BASE = "https://query1.finance.yahoo.com/v8/finance/chart";

async function twelveQuote(symbol, apiKey) {
  const url = new URL(TWELVE_DATA_BASE + "/quote");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("apikey", apiKey);
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  const data = await response.json();
  const price = Number(data.close);
  if (!response.ok || data.status === "error" || !Number.isFinite(price) || price <= 0) {
    throw new Error(data.message || data.code || `Twelve Data quote unavailable for ${symbol}`);
  }
  return {
    price,
    providerUpdatedAt: data.datetime || data.timestamp || null,
    previousClose: Number.isFinite(Number(data.previous_close)) ? Number(data.previous_close) : null,
    percentChange: Number.isFinite(Number(data.percent_change)) ? Number(data.percent_change) : null
  };
}

async function yahooQuote(symbol) {
  const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=5d&interval=1d`;
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 RAMAN/1.0" }
  });
  if (!response.ok) throw new Error(`Yahoo Finance unavailable for ${symbol} (${response.status})`);
  const data = await response.json();
  const result = data.chart?.result?.[0];
  const meta = result?.meta;
  const price = Number(meta?.regularMarketPrice ?? meta?.chartPreviousClose);
  const previousClose = Number(meta?.previousClose ?? meta?.chartPreviousClose);
  if (!Number.isFinite(price) || price <= 0) throw new Error(`No live quote for ${symbol}`);
  return {
    price,
    providerUpdatedAt: meta?.regularMarketTime ? new Date(meta.regularMarketTime * 1000).toISOString() : null,
    previousClose: Number.isFinite(previousClose) ? previousClose : null,
    percentChange: Number.isFinite(previousClose) && previousClose > 0 ? (price - previousClose) / previousClose * 100 : null
  };
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.TWELVE_DATA_API_KEY;
    let goldUsd, silverUsd, usdInr, source;
    if (apiKey) {
      try {
        [goldUsd, silverUsd, usdInr] = await Promise.all([
          twelveQuote("XAU/USD", apiKey),
          twelveQuote("XAG/USD", apiKey),
          twelveQuote("USD/INR", apiKey)
        ]);
        source = "Twelve Data API";
      } catch {
        [goldUsd, silverUsd, usdInr] = await Promise.all([
          yahooQuote("GC=F"),
          yahooQuote("SI=F"),
          yahooQuote("INR=X")
        ]);
        source = "Yahoo Finance (fallback)";
      }
    } else {
      [goldUsd, silverUsd, usdInr] = await Promise.all([
        yahooQuote("GC=F"),
        yahooQuote("SI=F"),
        yahooQuote("INR=X")
      ]);
      source = "Yahoo Finance";
    }

    const usdInrRate = usdInr.price;
    const goldInrPerOunce = goldUsd.price * usdInrRate;
    const silverInrPerOunce = silverUsd.price * usdInrRate;
    const gramsPerTroyOunce = 31.1034768;
    const gold24Per10g = goldInrPerOunce / gramsPerTroyOunce * 10;
    const silverPerKg = silverInrPerOunce / gramsPerTroyOunce * 1000;

    return res.status(200).json({
      currency: "INR",
      gold: {
        price24KPer10gINR: gold24Per10g,
        karatsPer10gINR: Object.fromEntries([24, 23, 22, 21, 20, 18, 14, 9].map(k => [String(k), gold24Per10g * k / 24])),
        sourceSymbol: "Gold futures × USD/INR",
        providerUpdatedAt: goldUsd.providerUpdatedAt,
        usdPricePerTroyOunce: goldUsd.price
      },
      silver: {
        pricePerKgINR: silverPerKg,
        sourceSymbol: "Silver futures × USD/INR",
        providerUpdatedAt: silverUsd.providerUpdatedAt,
        usdPricePerTroyOunce: silverUsd.price
      },
      fx: { symbol: "USD/INR", rate: usdInrRate, providerUpdatedAt: usdInr.providerUpdatedAt },
      source,
      fetchedAt: new Date().toISOString(),
      refreshHintSeconds: 60,
      note: "Indicative international market-derived rates; local jeweller prices, GST and making charges may differ."
    });
  } catch (error) {
    return res.status(502).json({
      error: "Free live Gold/Silver market feed is temporarily unavailable.",
      details: error.message
    });
  }
}
