function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function calculateIndicators(candles) {
  const rows = [...candles].sort((a, b) => String(a.datetime).localeCompare(String(b.datetime)));
  const closes = rows.map(c => num(c.close)).filter(v => v !== null);
  const highs = rows.map(c => num(c.high));
  const lows = rows.map(c => num(c.low));
  const volumes = rows.map(c => num(c.volume)).filter(v => v !== null);
  const sma = (values, period) => values.length >= period ? Number((values.slice(-period).reduce((a,b)=>a+b,0)/period).toFixed(4)) : null;
  let gains=0, losses=0;
  if (closes.length >= 15) {
    for (let i=closes.length-14;i<closes.length;i++) {
      const change=closes[i]-closes[i-1];
      if(change>0) gains+=change; else losses-=change;
    }
  }
  const rsi = closes.length >= 15 ? (losses===0 ? 100 : Number((100-(100/(1+gains/14/(losses/14)))).toFixed(2))) : null;
  const trs=[];
  for(let i=1;i<rows.length;i++){
    const h=highs[i], l=lows[i], prev=closes[i-1];
    if(h!==null&&h!==undefined&&l!==null&&l!==undefined&&prev!==undefined) trs.push(Math.max(h-l,Math.abs(h-prev),Math.abs(l-prev)));
  }
  return {
    candleCount: rows.length,
    firstCandle: rows[0]?.datetime || null,
    latestCandle: rows.at(-1)?.datetime || null,
    lastClose: closes.at(-1) ?? null,
    sma20: sma(closes,20),
    rsi14: rsi,
    atr14: trs.length >= 14 ? Number((trs.slice(-14).reduce((a,b)=>a+b,0)/14).toFixed(4)) : null,
    recentHigh: highs.filter(v=>v!==null&&v!==undefined).length ? Math.max(...highs.filter(v=>v!==null&&v!==undefined)) : null,
    recentLow: lows.filter(v=>v!==null&&v!==undefined).length ? Math.min(...lows.filter(v=>v!==null&&v!==undefined)) : null,
    volumeAvailable: volumes.length > 0,
    latestVolume: volumes.at(-1) ?? null
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Vercel." });
  const prompt = String(req.body?.prompt || "").trim().slice(0, 8000);
  if (!prompt) return res.status(400).json({ error: "Analysis prompt is required" });
  const marketData = req.body?.marketData || {};
  const candles = Array.isArray(marketData.candles) ? marketData.candles.slice(0, 100) : [];
  const indicators = calculateIndicators(candles);
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const evidence = {
    symbol: String(marketData.symbol || "").slice(0,30),
    quote: marketData.quote || null,
    historicalProvider: marketData.historySource || "unknown",
    interval: marketData.interval || "unknown",
    instrumentMeta: marketData.meta || {},
    calculatedIndicators: indicators,
    candles: candles,
    chatSnapshot: marketData && typeof marketData === "object" ? marketData : null
  };
  const system = "You are RAMAN AI Agent, an evidence-first market research assistant. Reply in simple Hindi. Use only supplied evidence. Clearly separate provider facts, mathematically calculated indicators, and your interpretation. Do not claim data is live unless provider timestamp/freshness confirms it. Never invent news, prices, dates, volume, indicators, support/resistance, targets or stop-loss. If evidence is incomplete, say exactly what is missing. Explain RSI/SMA/ATR only when values are present; these are descriptive indicators, not predictions. Support/resistance must be described as possible zones only when supported by repeated reactions in supplied candles. Give bullish, bearish and sideways scenarios with invalidation conditions, not a definitive personal instruction.  Mention the source, interval, latest candle timestamp and limitations. For chatbot requests, use chatSnapshot in the evidence JSON only as a limited snapshot: label it as a snapshot, use only values actually present, mention snapshotTime and individual source/update timestamps when available, and explicitly say when an item is unavailable. Do not infer missing prices or claim the snapshot is tick-by-tick live. No guaranteed accuracy or returns. Finish with a short risk checklist. Educational information only.";
  const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: system + "\nUser request: " + prompt + "\nStructured evidence JSON: " + JSON.stringify(evidence) }] }], generationConfig: { temperature: 0.15, maxOutputTokens: 1800 } })
  });
  const data = await upstream.json();
  if (!upstream.ok) return res.status(502).json({ error: data.error?.message || "Gemini request failed" });
  const answer = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n") || "No analysis returned.";
  return res.status(200).json({ answer, model, source: "Gemini", dataSource: marketData.historySource || "Unknown", indicators });
}
