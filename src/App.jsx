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
  { name: "NIFTY 50", value: "23,813.40", change: "+0.72%", up: true, points: [32,36,34,44,41,50,48,57,55,68,64,74] },
  { name: "SENSEX", value: "78,553.21", change: "+0.64%", up: true, points: [28,34,31,42,39,47,45,54,52,63,60,70] },
  { name: "BANK NIFTY", value: "51,204.80", change: "-0.18%", up: false, points: [66,62,67,58,61,52,56,49,52,43,46,40] }
];
const initialStocks = [
  { symbol: "RELIANCE", name: "Reliance Industries", price: "1,245.60", change: "+1.82%", up: true, volume: "8.4M", score: 82 },
  { symbol: "TCS", name: "Tata Consultancy", price: "3,890.20", change: "+0.94%", up: true, volume: "2.1M", score: 76 },
  { symbol: "HDFCBANK", name: "HDFC Bank", price: "1,682.35", change: "-0.56%", up: false, volume: "5.7M", score: 48 },
  { symbol: "INFY", name: "Infosys", price: "1,522.10", change: "+2.14%", up: true, volume: "4.3M", score: 88 },
  { symbol: "ICICIBANK", name: "ICICI Bank", price: "1,198.75", change: "+0.31%", up: true, volume: "3.8M", score: 69 }
];
const chartData = [
  { time: "09:15", price: 23420 }, { time: "10:00", price: 23485 },
  { time: "10:45", price: 23450 }, { time: "11:30", price: 23530 },
  { time: "12:15", price: 23505 }, { time: "13:00", price: 23620 },
  { time: "13:45", price: 23580 }, { time: "14:30", price: 23690 },
  { time: "15:15", price: 23813 }
];
const crypto = [
  { symbol: "BTC", name: "Bitcoin", price: "$96,420", change: "+2.41%", up: true },
  { symbol: "ETH", name: "Ethereum", price: "$3,420", change: "+1.18%", up: true },
  { symbol: "SOL", name: "Solana", price: "$184.20", change: "-0.82%", up: false }
];

function Sparkline({ points, up }) {
  const path = points.map((p, i) => `${i ? "L" : "M"} ${i * 7} ${42 - p * .42}`).join(" ");
  return <svg className="sparkline" viewBox="0 0 78 42" aria-hidden="true"><path d={path} fill="none" stroke={up ? "#31d6a0" : "#ff6b7d"} strokeWidth="2.5" strokeLinecap="round" /></svg>;
}
function StatCard({ item }) {
  return <article className="stat-card"><div className="stat-top"><span>{item.name}</span><span className="live-dot">DEMO</span></div><strong>{item.value}</strong><div className={item.up ? "positive" : "negative"}>{item.up ? <ArrowUpRight size={15}/> : <ArrowDownRight size={15}/>} {item.change} <span className="muted">today</span></div><Sparkline points={item.points} up={item.up}/></article>;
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
        setMetalPrices({ gold24: gram24 * 10, gold22: gram24 * 10 * 22 / 24, silverKg: silver.price / 31.1035 * 1000, updated: gold.updatedAtReadable || gold.updatedAt || "Recently" });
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
        if (!cancelled) setCryptoLive(false);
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
      const response = await fetch(apiBase + "/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: "You are RAMAN, a helpful Hindi and English conversational AI assistant. Answer clearly and naturally. For market or financial questions, provide educational information, distinguish facts from uncertainty, never invent live prices or news, and never claim to place trades. User message: " + message }) });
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
  const filtered = useMemo(() => initialStocks.filter(s => (s.symbol + s.name).toLowerCase().includes(query.toLowerCase())), [query]);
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
      <header className="topbar"><button className="menu-btn" onClick={() => setMobileMenu(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><div className="market-status"><i/> Market data demo</div><button className="icon-btn" onClick={() => setNotice("You’re all caught up.")}><Bell size={18}/></button><div className="avatar small">R</div></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow">TUESDAY, 29 DECEMBER 2026</div><h1>{active === "Overview" ? "Market overview" : active}</h1><p className="subhead">Your markets, watchlists and AI-assisted insights in one place.</p></div><div className="market-pill"><span className="pulse"/> MARKET <b>DEMO MODE</b></div></div>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
        {active === "Overview" || active === "Markets" ? <>
          <section className="section-block"><div className="section-heading"><div><h2>Market indices</h2><p>Indicative sample values · not live prices</p></div><span className="updated"><Clock3 size={14}/> Sample session</span></div><div className="stats-grid">{indices.map(item => <StatCard key={item.name} item={item}/>)}</div></section>
          <section className="section-block grid-main">
            <article className="panel chart-panel"><div className="panel-heading"><div><h2>NIFTY 50</h2><p>Intraday performance · illustrative chart</p></div><button className="period">1D <ChevronDown size={14}/></button></div><div className="chart-value">23,813.40 <span className="positive">+0.72%</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#bd9a53" stopOpacity={0.28}/><stop offset="95%" stopColor="#bd9a53" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#202b3e" vertical={false}/><XAxis dataKey="time" tick={{fill:"#758198",fontSize:11}} axisLine={false} tickLine={false}/><YAxis domain={["dataMin - 100","dataMax + 100"]} orientation="right" tick={{fill:"#758198",fontSize:11}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#111a2a",border:"1px solid #28364c",borderRadius:10}}/><Area type="monotone" dataKey="price" stroke="#d7b56d" strokeWidth={2.5} fill="url(#fill)"/></AreaChart></ResponsiveContainer></div></article>
            <article className="panel ai-card"><div className="ai-icon"><Sparkles size={20}/></div><div className="ai-label">RAMAN INTELLIGENCE</div><h2>AI Market Score</h2><div className="score-row"><strong>74</strong><span>/ 100</span><span className="score-badge">NEUTRAL+</span></div><div className="score-meter"><i/></div><p>Sample market sentiment indicates balanced momentum. Connect a verified data provider for real analysis.</p><button className="gold-button" onClick={() => showSection("AI Agent")}>Open AI analyzer <ArrowUpRight size={16}/></button></article>
          </section>
          <section className="section-block"><div className="section-heading"><div><h2>Trending stocks</h2><p>Illustrative watchlist data</p></div><button className="text-button" onClick={() => showSection("Markets")}>View markets <ArrowUpRight size={15}/></button></div><div className="panel table-panel"><div className="table-tools"><div className="tabs"><button className={marketTab === "Stocks" ? "tab active" : "tab"} onClick={() => setMarketTab("Stocks")}>Stocks</button><button className={marketTab === "Gainers" ? "tab active" : "tab"} onClick={() => setMarketTab("Gainers")}>Top gainers</button></div><div className="search-box"><Search size={15}/><input placeholder="Search symbol..." value={query} onChange={e => setQuery(e.target.value)}/></div></div><div className="table-scroll"><table><thead><tr><th>ASSET</th><th>LAST PRICE</th><th>CHANGE</th><th>VOLUME</th><th>AI SCORE</th><th>WATCH</th></tr></thead><tbody>{filtered.filter(s => marketTab === "Stocks" || s.up).map(s => <tr key={s.symbol}><td><b>{s.symbol}</b><small>{s.name}</small></td><td>₹{s.price}</td><td className={s.up ? "positive" : "negative"}>{s.change}</td><td>{s.volume}</td><td><span className="ai-score">{s.score}/100</span></td><td><button className={watchlist.includes(s.symbol) ? "star-btn on" : "star-btn"} onClick={() => toggleWatch(s.symbol)} aria-label="Toggle watchlist"><Star size={17} fill={watchlist.includes(s.symbol) ? "currentColor" : "none"}/></button></td></tr>)}</tbody></table></div></div></section>
        </> : null}
        {active === "AI Agent" && <section className="panel analyzer"><div className="ai-icon"><Bot size={22}/></div><h2>RAMAN AI Agent</h2><p>AI agent workflow: fetch market quote, inspect historical candles, calculate indicators, then explain the evidence and risks.</p><div className="analyzer-form"><input id="symbol" placeholder="Enter provider symbol" defaultValue="RELIANCE"/><select aria-label="AI analysis timeframe" value={aiInterval} onChange={e => setAiInterval(e.target.value)}><option value="5min">5 min</option><option value="15min">15 min</option><option value="1h">1 hour</option><option value="4h">4 hours</option><option value="1day">Daily</option><option value="1week">Weekly</option></select><button className="gold-button" disabled={apiBusy} onClick={runAiAnalysis}><Sparkles size={16}/> {apiBusy ? "Analyzing..." : "Analyze with AI"}</button></div>{apiError && <p className="negative">{apiError}</p>}{aiResult && <div className="analysis-result"><div><small>AI PROVIDER</small><strong>Gemini</strong></div><div><small>MARKET DATA</small><strong>{aiDataSource}</strong></div><p>{aiResult}</p></div>}</section>}
        {active === "Chatbot" && <section className="panel chat-panel">
          <div className="chat-heading"><div className="ai-icon"><Bot size={22}/></div><div><h2>RAMAN AI Chatbot</h2><p>Gemini AI · सामान्य बातचीत और मार्केट शिक्षा</p></div><button className="chat-clear" onClick={() => { setChatMessages([]); setChatError(""); }}><Trash2 size={15}/> Clear history</button></div>
          <div className="chat-messages">{chatMessages.length === 0 && <div className="chat-empty"><Sparkles size={25}/><h3>नमस्ते! मैं RAMAN हूँ।</h3><p>आप मुझसे शेयर मार्केट, क्रिप्टो, गोल्ड-सिल्वर या किसी भी सामान्य विषय पर सवाल पूछ सकते हैं।</p></div>}{chatMessages.map((m,i) => <div key={i} className={m.role === "user" ? "chat-message user" : "chat-message assistant"}><span>{m.role === "user" ? "आप" : "RAMAN AI"}</span><p>{m.text}</p></div>)}{chatBusy && <div className="chat-message assistant"><span>RAMAN AI</span><p>सोच रहा हूँ…</p></div>}</div>
          {chatError && <p className="negative chat-error">{chatError}</p>}
          <form className="chat-composer" onSubmit={e => { e.preventDefault(); sendChatMessage(); }}><input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="RAMAN से कुछ भी पूछें..." aria-label="Message RAMAN"/><button className="gold-button" type="submit" disabled={chatBusy || !chatInput.trim()}><Send size={16}/> भेजें</button></form>
          <p className="chat-note">बातचीत इस डिवाइस के ब्राउज़र में सेव होती है। AI जवाबों को महत्वपूर्ण फैसलों से पहले जाँचें।</p>
        </section>}
        {active === "Watchlist" && <section className="panel watch-panel"><h2>Your watchlist</h2><p>Saved symbols on this device session.</p>{initialStocks.filter(s => watchlist.includes(s.symbol)).map(s => <div className="watch-row" key={s.symbol}><div><b>{s.symbol}</b><small>{s.name}</small></div><strong>₹{s.price}</strong><span className={s.up ? "positive" : "negative"}>{s.change}</span><button className="star-btn on" onClick={() => toggleWatch(s.symbol)}><Star fill="currentColor" size={17}/></button></div>)}{!watchlist.length && <p>Your watchlist is empty. Add stocks from Markets.</p>}</section>}
        {active === "Gold & Silver" && <section className="section-block"><div className="section-heading"><div><h2>Gold & Silver rates</h2><p>Global spot reference converted to INR · not a local jeweller quote</p></div><span className="updated"><i className={metalLive ? "live-dot" : ""}/> {metalLive ? "Live feed" : "Connecting / unavailable"}</span></div><div className="crypto-grid"><article className="panel crypto-card"><div className="coin-icon">Au</div><b>Gold 24K · 10 grams</b><small>Indicative INR spot conversion</small><strong>{metalPrices ? "₹" + Math.round(metalPrices.gold24).toLocaleString("en-IN") : "—"}</strong></article><article className="panel crypto-card"><div className="coin-icon">Au</div><b>Gold 22K · 10 grams</b><small>Calculated from 24K spot</small><strong>{metalPrices ? "₹" + Math.round(metalPrices.gold22).toLocaleString("en-IN") : "—"}</strong></article><article className="panel crypto-card"><div className="coin-icon">Ag</div><b>Silver · 1 kilogram</b><small>Indicative INR spot conversion</small><strong>{metalPrices ? "₹" + Math.round(metalPrices.silverKg).toLocaleString("en-IN") : "—"}</strong></article></div><p className="disclaimer">{metalLive ? "Gold API global spot feed · refreshed about every 60 seconds. " + metalPrices.updated : "Live metal rates are not available right now."} Local taxes, GST, dealer premium, purity and making charges are not included.</p></section>}
        {active === "History" && <section className="section-block"><div className="section-heading"><div><h2>Price history</h2><p>Stocks, gold and silver · historical OHLC data from the available provider</p></div></div><article className="panel analyzer"><div className="analyzer-form"><select aria-label="History asset" value={historySymbol} onChange={e => setHistorySymbol(e.target.value)}><option value="RELIANCE">RELIANCE</option><option value="TCS">TCS</option><option value="GOLD">Gold (XAU/USD)</option><option value="SILVER">Silver (XAG/USD)</option></select><select value={historyInterval} onChange={e => setHistoryInterval(e.target.value)}><option value="1day">Daily</option><option value="1week">Weekly</option><option value="1month">Monthly</option><option value="5min">5 min</option><option value="15min">15 min</option></select><button className="gold-button" disabled={apiBusy} onClick={loadHistory}>{apiBusy ? "Loading..." : "View history"}</button></div>{apiError && <p className="negative">{apiError}</p>}{historyRows.length > 0 && <div className="table-scroll"><table><thead><tr><th>DATE</th><th>OPEN</th><th>HIGH</th><th>LOW</th><th>CLOSE</th><th>VOLUME</th></tr></thead><tbody>{historyRows.map((r,i) => <tr key={r.datetime || i}><td>{r.datetime}</td><td>{r.open}</td><td>{r.high}</td><td>{r.low}</td><td>{r.close}</td><td>{r.volume || "—"}</td></tr>)}</tbody></table></div>}</article></section>}
        {active === "Crypto" && <section className="section-block"><div className="section-heading"><div><h2>Crypto market</h2><p>USD prices · CoinGecko public market feed</p></div><span className="updated"><Coins size={14}/> {cryptoLive ? "Live · refreshes every 60 sec" : "Connecting to live feed"}</span></div><div className="crypto-grid">{cryptoPrices.map(c => <article className="panel crypto-card" key={c.symbol}><div className="coin-icon">{c.symbol.slice(0,1)}</div><b>{c.name}</b><small>{c.symbol}/USD</small><strong>{c.price}</strong><span className={c.up ? "positive" : "negative"}>{c.change}</span></article>)}</div><p className="disclaimer">{cryptoLive ? "Crypto quotes are supplied by CoinGecko and refresh every 60 seconds. Availability may vary." : "Live crypto feed is currently unavailable; displayed fallback values are illustrative only."} Crypto assets are volatile.</p></section>}
        <footer><span>© 2026 RAMAN</span><span><i/> Demo data · Not investment advice</span></footer>
      </div>
    </main>
  </div>;
}
export default App;