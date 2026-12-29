const FEED = "https://api.gold-api.com/price";

async function readMetal(code) {
  const response = await fetch(`${FEED}/${code}/INR`, {
    headers: { Accept: "application/json", "User-Agent": "RAMAN-live-metals/1.0" }
  });
  if (!response.ok) throw new Error(`${code} provider returned ${response.status}`);
  const data = await response.json();
  const price = Number(data.price);
  if (!Number.isFinite(price) || price <= 0) throw new Error(`${code} price unavailable`);
  return { pricePerTroyOunceINR: price, providerUpdatedAt: data.updatedAtReadable || data.updatedAt || null };
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const [gold, silver] = await Promise.all([readMetal("XAU"), readMetal("XAG")]);
    const gramsPerTroyOunce = 31.1034768;
    const gold24Per10g = gold.pricePerTroyOunceINR / gramsPerTroyOunce * 10;
    return res.status(200).json({
      currency: "INR",
      gold: {
        price24KPer10gINR: gold24Per10g,
        karatsPer10gINR: Object.fromEntries([24, 23, 22, 21, 20, 18, 14, 9].map(k => [String(k), gold24Per10g * k / 24])),
        providerUpdatedAt: gold.providerUpdatedAt
      },
      silver: {
        pricePerKgINR: silver.pricePerTroyOunceINR / gramsPerTroyOunce * 1000,
        providerUpdatedAt: silver.providerUpdatedAt
      },
      source: "gold-api.com XAU/INR and XAG/INR",
      fetchedAt: new Date().toISOString(),
      refreshHintSeconds: 60
    });
  } catch (error) {
    return res.status(502).json({ error: "Live Gold/Silver provider unavailable. No sample rates are returned.", details: error.message });
  }
}