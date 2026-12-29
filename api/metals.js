const BASE = "https://api.twelvedata.com";

async function quote(symbol, apiKey) {
  const url = new URL(BASE + "/quote");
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

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const apiKey = process.env.TWELVE_DATA_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Twelve Data API key is not configured. Add TWELVE_DATA_API_KEY in Vercel Environment Variables." });
  }
  try {
    const [goldUsd, silverUsd, usdInr] = await Promise.all([
      quote("XAU/USD", apiKey),
      quote("XAG/USD", apiKey),
      quote("USD/INR", apiKey)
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
        sourceSymbol: "XAU/USD × USD/INR",
        providerUpdatedAt: goldUsd.providerUpdatedAt,
        usdPricePerTroyOunce: goldUsd.price
      },
      silver: {
        pricePerKgINR: silverPerKg,
        sourceSymbol: "XAG/USD × USD/INR",
        providerUpdatedAt: silverUsd.providerUpdatedAt,
        usdPricePerTroyOunce: silverUsd.price
      },
      fx: { symbol: "USD/INR", rate: usdInr.price, providerUpdatedAt: usdInr.providerUpdatedAt },
      source: "Twelve Data API",
      fetchedAt: new Date().toISOString(),
      refreshHintSeconds: 60
    });
  } catch (error) {
    return res.status(502).json({
      error: "Twelve Data live Gold/Silver feed unavailable. No other provider or sample rates are used.",
      details: error.message
    });
  }
}
