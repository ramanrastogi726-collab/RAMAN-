import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Bot, CandlestickChart,
  ChevronDown, CircleDollarSign, Clock3, Coins, LayoutDashboard, Menu,
  Search, ShieldCheck, Sparkles, Star, TrendingUp, Wallet, X, History, Gem, MessageCircle, Send, Trash2
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";

const indices = [
  { name: "NIFTY 50", symbol: "NIFTY" },
  { name: "SENSEX", symbol: "SENSEX" },
  { name: "BANK NIFTY", symbol: "BANKNIFTY" }
];
const initialStocks = [
  { symbol: "RELIANCE", name: "Reliance Industries" },
  { symbol: "TCS", name: "Tata Consultancy Services" },
  { symbol: "HDFCBANK", name: "HDFC Bank" },
  { symbol: "INFY", name: "Infosys" },
  { symbol: "ICICIBANK", name: "ICICI Bank" }
];
const chartData = [];
const crypto = [];

function Sparkline({ points, up }) {
  const path = points.map((p, i) => `${i ? "L" : "M"} ${i * 7} ${42 - p * .42}`).join(" ");
  return <svg className="sparkline" viewBox="0 0 78 42" aria-hidden="true"><path d={path} fill="none" stroke={up ? "#31d6a0" : "#ff6b7d"} strokeWidth="2.5" strokeLinecap="round" /></svg>;
}
function StatCard({ item }) {
  const quote = item.quote;
  const change = Number(quote?.changePercent);
  const up = Number.isFinite(change) && change >= 0;
  return <article className="stat-card"><div className="stat-top"><span>{item.name}</span><span className="live-dot">{quote ? "FEED" : "NO DATA"}</span></div><strong>{quote ? Number(quote.price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</strong><div className={up ? "positive" : "negative"}>{quote && Number.isFinite(change) ? <>{up ? <ArrowUpRight size={15}/> : <ArrowDownRight size={15}/>} {change >= 0 ? "+" : ""}{change.toFixed(2)}%</> : "Change unavailable"} <span className="muted">today</span></div><small>{quote?.source || "Waiting for verified quote"}</small></article>;
}
function App() {
  const [metalPrices, setMetalPrices] = useState(null);
  const [metalLive, setMetalLive] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const loadMetals = async () => {
      try {
        const [goldRes, silverRes] = await Promise.all([
          fetch("https://api.gold-api.com/price/XAU/INR"),
          fetch("https://api.gold-api.com/price/XAG/INR")
        ]);
        if (!goldRes.ok || !silverRes.ok) throw new Error("Metals feed unavailable");
        const [gold, silver] = await Promise.all([goldRes.json(), silverRes.json()]);
        if (cancelled || typeof gold.price !== "number" || typeof silver.price !== "number") return;
        const gram24 = gold.price / 31.1035;
        setMetalPrices({ gold24: gram24 * 10, gold22: gram24 * 10 * 22 / 24, silverKg: silver.price / 31.1035 * 1000, updated: { gold: gold.updatedAtReadable || gold.updatedAt || new Date().toISOString(), silver: silver.updatedAtReadable || silver.updatedAt || new Date().toISOString() }, fetchedAt: new Date().toISOString() });
        setMetalLive(true);
      } catch { if (!cancelled) setMetalLive(false); }
    };
    loadMetals();
    const timer = window.setInterval(loadMetals, 60000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, []);
  const [cryptoPrices, setCryptoPrices] = useState(crypto);
  const [cryptoLive, setCryptoLive] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const loadCrypto = async () => {
      try {
        const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true");
        if (!response.ok) throw new Error("Market feed unavailable");
        const data = await response.json();
        if (cancelled) return;
        const rows = [
          { symbol: "BTC", name: "Bitcoin", id: "bitcoin" },
          { symbol: "ETH", name: "Ethereum", id: "ethereum" },
          { symbol: "SOL", name: "Solana", id: "solana" }
        ].map(item => {
          const quote = data[item.id];
          if (!quote || typeof quote.usd !== "number") throw new Error("Incomplete crypto feed");
          const change = Number(quote.usd_24h_change || 0);
          return { ...item, price: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(quote.usd), change: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`, up: change >= 0 };
        });
        setCryptoPrices(rows);
        setCryptoLive(true);
      } catch {
        if (!cancelled) { setCryptoPrices([]); setCryptoLive(false); }
      }
    };
    loadCrypto();
    const timer = window.setInterval(loadCrypto, 60000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, []);
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [watchlist, setWatchlist] = useState(["RELIANCE", "INFY"]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [marketTab, setMarketTab] = useState("Stocks");
  const [notice, setNotice] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [aiDataSource, setAiDataSource] = useState("Not verified");
  const [historySymbol, setHistorySymbol] = useState("RELIANCE");
  const [historyInterval, setHistoryInterval] = useState("1day");
  const [aiInterval, setAiInterval] = useState("1day");
  const [historyRows, setHistoryRows] = useState([]);
  const [apiBusy, setApiBusy] = useState(false);
  const [apiError, setApiError] = useState("");
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
  const [marketQuotes, setMarketQuotes] = useState({});
  const [marketUpdated, setMarketUpdated] = useState(null);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketFeedError, setMarketFeedError] = useState("");
  useEffect(() => {
    let cancelled = false;
    const symbols = [...indices.map(item => item.symbol), ...initialStocks.map(item => item.symbol)];
    const loadQuotes = async () => {
      setMarketLoading(true);
      const results = await Promise.allSettled(symbols.map(async symbol => {
        const response = await fetch(`${apiBase}/api/market?symbol=${encodeURIComponent(symbol)}`);
        const data = await response.json();
        if (!response.ok || data.error || !Number.isFinite(Number(data.price))) throw new Error(data.error || "Quote unavailable");
        return [symbol, data];
      }));
      if (cancelled) return;
      const next = {};
      results.forEach(result => { if (result.status === "fulfilled") next[result.value[0]] = result.value[1]; });
      setMarketQuotes(next);
      setMarketUpdated(new Date().toISOString());
      setMarketFeedError(Object.keys(next).length ? "" : "Market feed unavailable. No sample prices are shown.");
      setMarketLoading(false);
    };
    loadQuotes();
    const timer = window.setInterval(loadQuotes, 900000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [apiBase]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem("raman-chat-history") || "[]"); if (Array.isArray(saved)) setChatMessages(saved.slice(-100)); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem("raman-chat-history", JSON.stringify(chatMessages.slice(-100))); } catch {} }, [chatMessages]);
  const sendChatMessage = async () => {
    const message = chatInput.trim();
    if (!message || chatBusy) return;
    setChatMessages(old => [...old, { role: "user", text: message, time: new Date().toISOString() }].slice(-100));
    setChatInput(""); setChatBusy(true); setChatError("");
    try {
      const response = await fetch(apiBase + "/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: "You are RAMAN, a helpful Hindi and English conversational AI assistant. Answer in the user's language. For live market data, use ONLY the supplied Gold and Silver snapshot. Do not use or discuss stock indices, individual stocks or crypto as live data. If asked about those assets, say this chatbot's live feed is limited to Gold and Silver. Clearly label metal prices as indicative global spot conversions in INR, not local jeweller rates. Mention each metal's provider update time and the app fetch time. Never invent prices or timestamps, never promise returns, and never claim to place trades. For financial questions give educational information and explain uncertainty. User message: " + message,
          marketData: {
            snapshotTime: new Date().toISOString(),
            metals: metalPrices ? {
              gold24INRPer10g: metalPrices.gold24,
              gold22INRPer10g: metalPrices.gold22,
              silverINRPerKg: metalPrices.silverKg,
              source: "gold-api.com indicative global spot conversion",
              goldProviderUpdatedAt: metalPrices.updated.gold,
              silverProviderUpdatedAt: metalPrices.updated.silver,
              appFetchedAt: metalPrices.fetchedAt
            } : { unavailable: true, source: "gold-api.com" }
          }
        })
      });
      const result = await response.json();
      if (!response.ok || result.error) throw new Error(result.error || "RAMAN AI जवाब नहीं दे पाया।");
      setChatMessages(old => [...old, { role: "assistant", text: result.answer || "माफ़ कीजिए, कोई जवाब नहीं मिला।", time: new Date().toISOString() }].slice(-100));
    } catch (error) { setChatError(error.message || "API connection failed"); }
    finally { setChatBusy(false); }
  };
  const runAiAnalysis = async () => {
    setApiBusy(true); setApiError(""); setAiResult("");
    try {
      const symbol = document.getElementById("symbol")?.value || "RELIANCE";
      const quoteResponse = await fetch(`${apiBase}/api/market?symbol=${encodeURIComponent(symbol)}`);
      const market = await quoteResponse.json();
      if (!quoteResponse.ok || market.error) throw new Error(market.error || "Latest quote unavailable");
      const historyResponse = await fetch(`${apiBase}/api/history?symbol=${encodeURIComponent(symbol)}&interval=${aiInterval}`);
      const history = await historyResponse.json();
      if (!historyResponse.ok || history.error) throw new Error(history.error || "OHLC history unavailable");
      const candles = (history.values || []).slice(0, 20).map(c => ({
        datetime: c.datetime, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume ?? null
      }));
      if (!candles.length) throw new Error("No historical candles returned for this symbol and timeframe.");
      const resultResponse = await fetch(`${apiBase}/api/ai`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `Analyze ${symbol} in simple Hindi. Use the structured market data supplied separately. Explain what is measured, what is interpretation, and what is unknown. State latest candle timestamp and freshness. Discuss trend, momentum, volatility, volume only if present, support/resistance only if repeated reactions justify it, and bullish/bearish/sideways scenarios with invalidation. Never invent news, price levels, targets or stop-loss. Do not give guaranteed BUY/SELL signals. End with risks and a checklist before action. Educational information only.`, marketData: { symbol, quote: market, historySource: history.source, interval: aiInterval, meta: history.meta || {}, candles } })
      });
      const result = await resultResponse.json();
      if (!resultResponse.ok || result.error) throw new Error(result.error || "AI analysis failed");
      setAiResult(result.answer); setAiDataSource(result.dataSource || history.source || "Unknown"); setAnalyzed(true);
    } catch (e) { setApiError(e.message || "API connection failed"); }
    finally { setApiBusy(false); }
  };
  const loadHistory = async () => {
    setApiBusy(true); setApiError(""); setHistoryRows([]);
    try {
      const result = await fetch(`${apiBase}/api/history?symbol=${encodeURIComponent(historySymbol)}&interval=${historyInterval}`).then(r => r.json());
      if (result.error) throw new Error(result.error);
      setHistoryRows(result.values || []);
    } catch (e) { setApiError(e.message || "History API connection failed"); }
    finally { setApiBusy(false); }
  };
  const liveIndices = indices.map(item => ({ ...item, quote: marketQuotes[item.symbol] }));
  const liveStocks = initialStocks.map(item => ({ ...item, quote: marketQuotes[item.symbol] }));
  const filtered = useMemo(() => liveStocks.filter(s => (s.symbol + s.name).toLowerCase().includes(query.toLowerCase())), [query, marketQuotes]);
  const nav = [
    { label: "Overview", icon: LayoutDashboard }, { label: "Markets", icon: CandlestickChart },
    { label: "AI Agent", icon: Bot }, { label: "Chatbot", icon: MessageCircle }, { label: "Watchlist", icon: Star },
    { label: "Crypto", icon: Coins }, { label: "History", icon: History }, { label: "Gold & Silver", icon: Gem }
  ];
  const toggleWatch = symbol => setWatchlist(old => old.includes(symbol) ? old.filter(x => x !== symbol) : [...old, symbol]);
  const showSection = label => { setActive(label); setMobileMenu(false); setNotice(""); };
  return <div className="app-shell">
    <aside className={mobileMenu ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brand-mark">R</div><div><b>RAMAN</b><span>SMART MARKET INTELLIGENCE</span></div><button className="close-menu" onClick={() => setMobileMenu(false)}><X size={19}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({label, icon: Icon}) => <button key={label} className={active === label ? "nav-item selected" : "nav-item"} onClick={() => showSection(label)}><Icon size={18}/>{label}{label === "AI Agent" && <span className="new-tag">AI</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span><b>Secure workspace</b><small>Demo environment</small></span></div><div className="profile"><div className="avatar">R</div><span><b>RAMAN</b><small>Personal account</small></span><ChevronDown size={15}/></div></div>
    </aside>
    {mobileMenu && <button className="scrim" onClick={() => setMobileMenu(false)} aria-label="Close menu"/>}
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={() => setMobileMenu(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><div className="market-status"><i/> {marketLoading ? "Checking market feed" : Object.keys(marketQuotes).length ? "Quotes connected" : "Market feed unavailable"}</div><button className="icon-btn" onClick={() => setNotice("You’re all caught up.")}><Bell size={18}/></button><div className="avatar small">R</div></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase()}</div><h1>{active === "Overview" ? "Market overview" : active}</h1><p className="subhead">Your markets, watchlists and AI-assisted insights in one place.</p></div><div className="market-pill"><span className="pulse"/> MARKET <b>{marketLoading ? "CHECKING" : Object.keys(marketQuotes).length ? "FEED CONNECTED" : "NO LIVE DATA"}</b></div></div>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
        {active === "Overview" || active === "Markets" ? <>
          <section className="section-block"><div className="section-heading"><div><h2>Market indices</h2><p>Provider quotes · refresh about every 15 minutes; not tick-by-tick</p></div><span className="updated"><Clock3 size={14}/> {marketUpdated ? new Date(marketUpdated).toLocaleTimeString() : marketLoading ? "Checking…" : "No update"}</span></div><div className="stats-grid">{liveIndices.map(item => <StatCard key={item.name} item={item}/>)}</div>{marketFeedError && <p className="negative">{marketFeedError}</p>}</section>
          <section className="section-block grid-main">
            <article className="panel chart-panel"><div className="panel-heading"><div><h2>NIFTY 50</h2><p>Live chart history is not connected yet</p></div><button className="period">1D <ChevronDown size={14}/></button></div><div className="chart-value">{marketQuotes.NIFTY ? Number(marketQuotes.NIFTY.price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</div><div className="chart-wrap">Historical chart will appear after verified OHLC history is connected.</div></article>
            <article className="panel ai-card"><div className="ai-icon"><Sparkles size={20}/></div><div className="ai-label">RAMAN INTELLIGENCE</div><h2>AI Market Score</h2><div className="score-row"><strong>—</strong><span>/ 100</span><span className="score-badge">NOT SCORED</span></div><p>No market score is shown until fresh market data has been analyzed.</p><button className="gold-button" onClick={() => showSection("AI Agent")}>Open AI analyzer <ArrowUpRight size={16}/></button></article>
          </section>
          <section className="section-block"><div className="section-heading"><div><h2>Trending stocks</h2><p>Verified provider quotes only · no placeholder prices</p></div><button className="text-button" onClick={() => showSection("Markets")}>View markets <ArrowUpRight size={15}/></button></div><div className="panel table-panel"><div className="table-tools"><div className="tabs"><button className={marketTab === "Stocks" ? "tab active" : "tab"} onClick={() => setMarketTab("Stocks")}>Stocks</button><button className={marketTab === "Gainers" ? "tab active" : "tab"} onClick={() => setMarketTab("Gainers")}>Top gainers</button></div><div className="search-box"><Search size={15}/><input placeholder="Search symbol..." value={query} onChange={e => setQuery(e.target.value)}/></div></div><div className="table-scroll"><table><thead><tr><th>ASSET</th><th>LAST PRICE</th><th>CHANGE</th><th>VOLUME</th><th>AI SCORE</th><th>WATCH</th></tr></thead><tbody>{filtered.filter(s => marketTab === "Stocks" || Number(s.quote?.changePercent) > 0).map(s => <tr key={s.symbol}><td><b>{s.symbol}</b><small>{s.name}</small></td><td>{s.quote ? "₹" + Number(s.quote.price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</td><td className={Number(s.quote?.changePercent) >= 0 ? "positive" : "negative"}>{s.quote?.changePercent != null && Number.isFinite(Number(s.quote.changePercent)) ? (Number(s.quote.changePercent) >= 0 ? "+" : "") + Number(s.quote.changePercent).toFixed(2) + "%" : "—"}</td><td>—</td><td><span className="ai-score">Not scored</span></td><td><button className={watchlist.includes(s.symbol) ? "star-btn on" : "star-btn"} onClick={() => toggleWatch(s.symbol)} aria-label="Toggle watchlist"><Star size={17} fill={watchlist.includes(s.symbol) ? "currentColor" : "none"}/></button></td></tr>)}</tbody></table></div></div></section>
        </> : null}
        {active === "AI Agent" && <section className="panel analyzer"><div className="ai-icon"><Bot size={22}/></div><h2>RAMAN AI Agent</h2><p>AI agent workflow: fetch market quote, inspect historical candles, calculate indicators, then explain the evidence and risks.</p><div className="analyzer-form"><input id="symbol" placeholder="Enter provider symbol" defaultValue="RELIANCE"/><select aria-label="AI analysis timeframe" value={aiInterval} onChange={e => setAiInterval(e.target.value)}><option value="5min">5 min</option><option value="15min">15 min</option><option value="1h">1 hour</option><option value="4h">4 hours</option><option value="1day">Daily</option><option value="1week">Weekly</option></select><button className="gold-button" disabled={apiBusy} onClick={runAiAnalysis}><Sparkles size={16}/> {apiBusy ? "Analyzing..." : "Analyze with AI"}</button></div>{apiError && <p className="negative">{apiError}</p>}{aiResult && <div className="analysis-result"><div><small>AI PROVIDER</small><strong>Gemini</strong></div><div><small>MARKET DATA</small><strong>{aiDataSource}</strong></div><p>{aiResult}</p></div>}</section>}
        {active === "Chatbot" && <section className="panel chat-panel">
          <div className="chat-heading"><div className="ai-icon"><Bot size={22}/></div><div><h2>RAMAN AI Chatbot</h2><p>Gemini AI · सामान्य बातचीत + Gold/Silver data</p></div><button className="chat-clear" onClick={() => { setChatMessages([]); setChatError(""); }}><Trash2 size={15}/> Clear history</button></div>
          <div className="chat-messages">{chatMessages.length === 0 && <div className="chat-empty"><Sparkles size={25}/><h3>नमस्ते! मैं RAMAN हूँ।</h3><p>आप मुझसे किसी भी सामान्य विषय पर बात कर सकते हैं। लाइव मार्केट डेटा अभी केवल Gold और Silver का उपलब्ध है।</p></div>}{chatMessages.map((m,i) => <div key={i} className={m.role === "user" ? "chat-message user" : "chat-message assistant"}><span>{m.role === "user" ? "आप" : "RAMAN AI"}</span><p>{m.text}</p></div>)}{chatBusy && <div className="chat-message assistant"><span>RAMAN AI</span><p>सोच रहा हूँ…</p></div>}</div>
          {chatError && <p className="negative chat-error">{chatError}</p>}
          <form className="chat-composer" onSubmit={e => { e.preventDefault(); sendChatMessage(); }}><input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="RAMAN से कुछ भी पूछें..." aria-label="Message RAMAN"/><button className="gold-button" type="submit" disabled={chatBusy || !chatInput.trim()}><Send size={16}/> भेजें</button></form>
          <p className="chat-note">बातचीत इस डिवाइस के ब्राउज़र में सेव होती है। AI जवाबों को महत्वपूर्ण फैसलों से पहले जाँचें।</p>
        </section>}
        {active === "Watchlist" && <section className="panel watch-panel"><h2>Your watchlist</h2><p>Saved symbols on this device session.</p>{liveStocks.filter(s => watchlist.includes(s.symbol)).map(s => <div className="watch-row" key={s.symbol}><div><b>{s.symbol}</b><small>{s.name}</small></div><strong>{s.quote ? "₹" + Number(s.quote.price).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</strong><span className={Number(s.quote?.changePercent) >= 0 ? "positive" : "negative"}>{s.quote?.changePercent != null && Number.isFinite(Number(s.quote.changePercent)) ? Number(s.quote.changePercent).toFixed(2) + "%" : "—"}</span><button className="star-btn on" onClick={() => toggleWatch(s.symbol)}><Star fill="currentColor" size={17}/></button></div>)}{!watchlist.length && <p>Your watchlist is empty. Add stocks from Markets.</p>}</section>}
        {active === "Gold & Silver" && <section className="section-block"><div className="section-heading"><div><h2>Gold & Silver rates</h2><p>Global spot reference converted to INR · not a local jeweller quote</p></div><span className="updated"><i className={metalLive ? "live-dot" : ""}/> {metalLive ? "Live feed" : "Connecting / unavailable"}</span></div><div className="crypto-grid"><article className="panel crypto-card"><div className="coin-icon">Au</div><b>Gold 24K · 10 grams</b><small>Indicative INR spot conversion</small><strong>{metalPrices ? "₹" + Math.round(metalPrices.gold24).toLocaleString("en-IN") : "—"}</strong></article><article className="panel crypto-card"><div className="coin-icon">Au</div><b>Gold 22K · 10 grams</b><small>Calculated from 24K spot</small><strong>{metalPrices ? "₹" + Math.round(metalPrices.gold22).toLocaleString("en-IN") : "—"}</strong></article><article className="panel crypto-card"><div className="coin-icon">Ag</div><b>Silver · 1 kilogram</b><small>Indicative INR spot conversion</small><strong>{metalPrices ? "₹" + Math.round(metalPrices.silverKg).toLocaleString("en-IN") : "—"}</strong></article></div><p className="disclaimer">{metalLive ? "Gold API global spot feed · refreshed about every 60 seconds. " + ("Gold updated: " + metalPrices.updated.gold + " · Silver updated: " + metalPrices.updated.silver) : "Live metal rates are not available right now."} Local taxes, GST, dealer premium, purity and making charges are not included.</p></section>}
        {active === "History" && <section className="section-block"><div className="section-heading"><div><h2>Price history</h2><p>Stocks, gold and silver · historical OHLC data from the available provider</p></div></div><article className="panel analyzer"><div className="analyzer-form"><select aria-label="History asset" value={historySymbol} onChange={e => setHistorySymbol(e.target.value)}><option value="RELIANCE">RELIANCE</option><option value="TCS">TCS</option><option value="GOLD">Gold (XAU/USD)</option><option value="SILVER">Silver (XAG/USD)</option></select><select value={historyInterval} onChange={e => setHistoryInterval(e.target.value)}><option value="1day">Daily</option><option value="1week">Weekly</option><option value="1month">Monthly</option><option value="5min">5 min</option><option value="15min">15 min</option></select><button className="gold-button" disabled={apiBusy} onClick={loadHistory}>{apiBusy ? "Loading..." : "View history"}</button></div>{apiError && <p className="negative">{apiError}</p>}{historyRows.length > 0 && <div className="table-scroll"><table><thead><tr><th>DATE</th><th>OPEN</th><th>HIGH</th><th>LOW</th><th>CLOSE</th><th>VOLUME</th></tr></thead><tbody>{historyRows.map((r,i) => <tr key={r.datetime || i}><td>{r.datetime}</td><td>{r.open}</td><td>{r.high}</td><td>{r.low}</td><td>{r.close}</td><td>{r.volume || "—"}</td></tr>)}</tbody></table></div>}</article></section>}
        {active === "Crypto" && <section className="section-block"><div className="section-heading"><div><h2>Crypto market</h2><p>USD prices · CoinGecko public market feed</p></div><span className="updated"><Coins size={14}/> {cryptoLive ? "Live · refreshes every 60 sec" : "Connecting to live feed"}</span></div><div className="crypto-grid">{cryptoPrices.map(c => <article className="panel crypto-card" key={c.symbol}><div className="coin-icon">{c.symbol.slice(0,1)}</div><b>{c.name}</b><small>{c.symbol}/USD</small><strong>{c.price}</strong><span className={c.up ? "positive" : "negative"}>{c.change}</span></article>)}</div><p className="disclaimer">{cryptoLive ? "Crypto quotes are supplied by CoinGecko and refresh every 60 seconds. Availability may vary." : "Live crypto feed is currently unavailable; no placeholder prices are shown."} Crypto assets are volatile.</p></section>}
        <footer><span>© 2026 RAMAN</span><span><i/> Provider data · Not investment advice</span></footer>
      </div>
    </main>
  </div>;
}
export default App;