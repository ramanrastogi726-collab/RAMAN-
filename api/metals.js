const YAHOO_BASE = "https://query1.finance.yahoo.com/v8/finance/chart";

async function yahooQuote(symbol) {
  const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=5d&interval=1d`;
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 RAMAN/1.0" }
  });
  if (!response.ok) throw new Error(`Yahoo Finance unavailable for ${symbol} (${response.status})`);
  const data = await response.json();
  const meta = data.chart?.result?.[0]?.meta;
  const price = Number(meta?.regularMarketPrice ?? meta?.chartPreviousClose);
  const previousClose = Number(meta?.previousClose ?? meta?.chartPreviousClose);
  if (!Number.isFinite(price) || price <= 0) throw new Error(`No quote available for ${symbol}`);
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
    const [goldUsd, silverUsd, usdInr] = await Promise.all([
      yahooQuote("GC=F"),
      yahooQuote("SI=F"),
      yahooQuote("INR=X")
    ]);

    const goldInrPerOunce = goldUsd.price * usdInr.price;
    const silverInrPerOunce = silverUsd.price * usdInr.price;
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
      fx: { symbol: "USD/INR", rate: usdInr.price, providerUpdatedAt: usdInr.providerUpdatedAt },
      source: "Yahoo Finance",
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
