import { useEffect, useMemo, useRef, useState } from 'react'
import MarketWorkspace from './MarketWorkspace.jsx'
import TradePlanner from './TradePlanner.jsx'
import Academy from './Academy.jsx'
import Auth from './Auth.jsx'
import NexusAgents from './NexusAgents.jsx'
import { PerformanceCentre, EconomicCalendar, BrokerDirectory, SettingsCentre, SecurityCentre, HelpLegal } from './PlatformModules.jsx'
import CommunitySection from './CommunitySection.jsx'
import NexusLiveVoice from './NexusLiveVoice.jsx'
import { supabase } from './lib/supabase.js'
import * as signalR from '@microsoft/signalr'
import {
  Activity, ArrowUpRight, BarChart3, BookOpen, Calculator, ClipboardCheck, ChevronRight, CircleHelp,
  LayoutDashboard, Menu, Plus, ShieldCheck, TrendingUp, Wallet, X,
  Bot, CandlestickChart, Trash2, Target, GraduationCap,
  UserRound, ChevronDown, LogOut, Mail, CalendarDays, Building2, Users, Settings, Shield, LifeBuoy, LineChart, Cable
} from 'lucide-react'

function WelcomeSplash() {
  return <div className="nexus-welcome" role="status" aria-label="Welcome to Nexus">
    <div className="nexus-welcome-grid" />
    <div className="nexus-scene-stars">{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</div>
    <div className="nexus-galaxy-haze" aria-hidden="true" />
    <div className="nexus-shooting-star nexus-shooting-star-one" />

    <div className="nexus-laptop-art" aria-hidden="true">
      <div className="nexus-laptop-screen">
        <div className="nexus-laptop-topbar"><i /><i /><i /><b>MARKET OVERVIEW</b></div>
        <div className="nexus-laptop-chart">
          <span className="nexus-chart-label">BTC / USD</span>
          <svg viewBox="0 0 280 112" role="presentation">
            <path className="nexus-chart-gridline" d="M0 25H280 M0 55H280 M0 85H280" />
            <path className="nexus-chart-area" d="M5 88 L32 76 L55 81 L79 52 L101 63 L127 35 L151 48 L177 25 L201 40 L225 13 L250 25 L275 5 L275 112 L5 112Z" />
            <path className="nexus-chart-line" d="M5 88 L32 76 L55 81 L79 52 L101 63 L127 35 L151 48 L177 25 L201 40 L225 13 L250 25 L275 5" />
            <circle className="nexus-chart-point" cx="275" cy="5" r="4" />
          </svg>
          <div className="nexus-laptop-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
        </div>
      </div>
      <div className="nexus-laptop-base" />
      <div className="nexus-laptop-shadow" />
    </div>

    <div className="nexus-float-card nexus-float-card-market">
      <span className="nexus-float-card-kicker">MARKET PULSE</span>
      <strong>+2.84%</strong><small>Trend momentum</small>
      <div className="nexus-mini-bars"><i /><i /><i /><i /><i /><i /><i /></div>
    </div>
    <div className="nexus-float-card nexus-float-card-community">
      <div className="nexus-people-icons"><i><Users size={14}/></i><i><Users size={14}/></i><i><Users size={14}/></i></div>
      <strong>One connected space</strong><small>Learn · Share · Grow</small>
    </div>
    <div className="nexus-float-card nexus-float-card-signal">
      <span>LIVE SIGNAL</span><strong>BUY <i>↗</i></strong><small>EUR / USD</small>
    </div>

    <div className="nexus-brand-lockup">
      <div className="nexus-brand-mark">N</div>
      <strong>NEXUS</strong>
      <span>TRADING • INTELLIGENCE • COMMUNITY</span>
    </div>
    <small className="nexus-welcome-tagline">Where markets and people connect.</small>
    <div className="nexus-welcome-progress"><i /></div>
  </div>
}

const navigation = [
  { id: 'overview', label: 'Home', icon: LayoutDashboard },
  { id: 'markets', label: 'Nexus Terminal', icon: CandlestickChart },
  { id: 'agents', label: 'Nexus AI Traders', icon: Activity },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'assistant', label: 'Nexus Intelligence', icon: Bot },
  { id: 'analysis', label: 'Nexus Labs', icon: Activity },
  { id: 'risk', label: 'Risk calculator', icon: Calculator },
  { id: 'planner', label: 'Trade planner', icon: ClipboardCheck },
  { id: 'journal', label: 'Nexus Journal', icon: BookOpen },
  { id: 'performance', label: 'Nexus Insights', icon: LineChart },
  { id: 'academy', label: 'Nexus Academy', icon: GraduationCap },
  { id: 'calendar', label: 'Economic calendar', icon: CalendarDays },
  { id: 'mt5', label: 'MT5 Connection', icon: Cable },
  { id: 'brokers', label: 'Broker directory', icon: Building2 },
  { id: 'security', label: 'Nexus Shield', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & legal', icon: LifeBuoy },
]

const instruments = ['XAU/USD', 'XAG/USD', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD', 'USD/CHF', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'AUD/JPY', 'EUR/AUD', 'GBP/AUD', 'USD/SGD', 'BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'US30', 'US500', 'US100', 'UK100', 'GER40', 'AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA']
const WATCHLIST_SYMBOLS = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CHF', 'USD/CAD', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'AUD/JPY', 'EUR/AUD', 'GBP/AUD', 'USD/SGD', 'XAU/USD', 'XAG/USD', 'BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'US500', 'US100', 'US30', 'UK100', 'GER40', 'AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA'];
const BIQUOTE_SYMBOLS = { 'BTC/USDT':'BTCUSD', 'ETH/USDT':'ETHUSD', 'SOL/USDT':'SOLUSD' };
const MARKET_NAMES = { 'EUR/USD':'Euro / US Dollar', 'GBP/USD':'British Pound / US Dollar', 'USD/JPY':'US Dollar / Japanese Yen', 'AUD/USD':'Australian Dollar / US Dollar', 'USD/CHF':'US Dollar / Swiss Franc', 'USD/CAD':'US Dollar / Canadian Dollar', 'NZD/USD':'New Zealand Dollar / US Dollar', 'EUR/GBP':'Euro / British Pound', 'EUR/JPY':'Euro / Japanese Yen', 'GBP/JPY':'British Pound / Japanese Yen', 'XAU/USD':'Gold / US Dollar', 'XAG/USD':'Silver / US Dollar', 'BTC/USDT':'Bitcoin / USDT', 'ETH/USDT':'Ethereum / USDT', 'SOL/USDT':'Solana / USDT', 'US500':'S&P 500 Index', 'US100':'Nasdaq 100 Index', 'US30':'Dow Jones Index', 'UK100':'FTSE 100 Index', 'GER40':'DAX 40 Index', 'AAPL':'Apple', 'MSFT':'Microsoft', 'NVDA':'NVIDIA', 'AMZN':'Amazon', 'TSLA':'Tesla' };

function readTrades() {
  try {
    const saved = localStorage.getItem('yujay-trading-journal-v1')
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

function StatCard({ label, value, note, icon: Icon }) {
  return <article className="stat-card">
    <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div>
    <strong>{value}</strong><small>{note}</small>
  </article>
}

function SectionTitle({ eyebrow, title, children }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h3>{title}</h3></div>{children}</div>
}

function MarketTable({ onSelectMarket, symbols = WATCHLIST_SYMBOLS }) {
  const activeSymbols = symbols?.length ? symbols : ['XAU/USD'];
  const symbolKey = activeSymbols.join('|');
  const [markets, setMarkets] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    let active = true;
    let fallbackTimer = null;
    let connection = null;
    let streamActive = false;
    let restInFlight = false;
    const providerSymbols = activeSymbols.map(symbol => BIQUOTE_SYMBOLS[symbol] || symbol.replace(/[^A-Z0-9]/g, ''));

    const mapTick = (symbol, tick) => {
      const mid = tick?.mid != null && Number.isFinite(Number(tick.mid))
        ? Number(tick.mid)
        : tick?.bid != null && tick?.ask != null && Number.isFinite(Number(tick.bid)) && Number.isFinite(Number(tick.ask))
          ? (Number(tick.bid) + Number(tick.ask)) / 2 : null;
      if (mid == null) return { symbol, status: 'unavailable' };
      const timestamp = tick.timestamp || tick.lastQuoteAt || tick.time || null;
      const age = Number.isFinite(Number(tick.quoteAgeSeconds))
        ? Number(tick.quoteAgeSeconds)
        : timestamp && Number.isFinite(Date.parse(timestamp))
          ? Math.max(0, (Date.now() - Date.parse(timestamp)) / 1000) : null;
      const closed = String(tick.marketState || '').toLowerCase() === 'closed';
      const stale = Boolean(tick.stale) || (age != null && age > 300);
      const change = Number(tick.dayDiffPercent);
      return {
        symbol, price: mid,
        changePct: closed || stale || tick.dayDiffPercent == null || !Number.isFinite(change) ? null : change,
        timestamp,
        status: closed ? 'closed' : stale ? 'stale' : 'live'
      };
    };

    const applyTick = tick => {
      if (!active || !tick?.symbol) return;
      const symbol = activeSymbols.find(item => (BIQUOTE_SYMBOLS[item] || item.replace(/[^A-Z0-9]/g, '')) === String(tick.symbol).toUpperCase());
      if (!symbol) return;
      const mapped = mapTick(symbol, tick);
      setMarkets(current => {
        const previous = current.find(item => item.symbol === symbol);
        const quote = mapped.changePct == null && mapped.status === 'live' && previous?.changePct != null
          ? { ...mapped, changePct: previous.changePct }
          : mapped;
        const next = previous
          ? current.map(item => item.symbol === symbol ? quote : item)
          : [...current, quote];
        return activeSymbols.map(name => next.find(item => item.symbol === name) || { symbol: name, status: 'unavailable' });
      });
      setUpdatedAt(new Date().toISOString());
      setLoading(false);
    };

    const refresh = async () => {
      if (!active || streamActive || restInFlight) return;
      restInFlight = true;
      try {
        const params = new URLSearchParams();
        providerSymbols.forEach(symbol => params.append('symbols', symbol));
        const response = await fetch('https://biquote.io/api/latest?' + params.toString(), { signal: AbortSignal.timeout(12000) });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || payload.error || 'Market watchlist unavailable');
        if (streamActive) return;
        for (const symbol of activeSymbols) {
          const providerSymbol = BIQUOTE_SYMBOLS[symbol] || symbol.replace(/[^A-Z0-9]/g, '');
          const tick = Array.isArray(payload) ? payload.find(item => item?.symbol === providerSymbol)
            : payload?.[providerSymbol] || payload?.items?.find(item => item?.symbol === providerSymbol);
          if (tick) applyTick({ ...tick, symbol: tick.symbol || providerSymbol });
        }
        if (active) setLoading(false);
      } catch {
        if (active) setLoading(false);
      } finally {
        restInFlight = false;
      }
    };

    const startFallback = () => {
      if (!active || fallbackTimer) return;
      refresh();
      fallbackTimer = setInterval(refresh, 30000);
    };

    refresh();
    connection = new signalR.HubConnectionBuilder()
      .withUrl('https://biquote.io/hubs/tick')
      .withAutomaticReconnect()
      .build();
    connection.on('ReceiveTick', applyTick);
    connection.onreconnected(async () => {
      try {
        if (fallbackTimer) { clearInterval(fallbackTimer); fallbackTimer = null; }
        await refresh();
        streamActive = true;
        await connection.invoke('Subscribe', providerSymbols);
        if (!active) return;
        setStreaming(true);
      } catch {
        if (active) { streamActive = false; setStreaming(false); startFallback(); }
      }
    });
    connection.onclose(() => {
      if (active) { streamActive = false; setStreaming(false); startFallback(); }
    });
    connection.start()
      .then(() => connection.invoke('Subscribe', providerSymbols))
      .then(() => {
        if (!active) return;
        streamActive = true;
        setStreaming(true);
        if (fallbackTimer) { clearInterval(fallbackTimer); fallbackTimer = null; }
      })
      .catch(() => {
        if (active) { streamActive = false; setStreaming(false); startFallback(); }
      });

    return () => {
      active = false;
      if (fallbackTimer) clearInterval(fallbackTimer);
      connection?.stop().catch(() => {});
    };
  }, [symbolKey]);

  const formatPrice = value => {
    if (!Number.isFinite(value)) return '—';
    return value.toLocaleString(undefined, { maximumFractionDigits: value >= 1000 ? 2 : value >= 10 ? 4 : 6 });
  };
  return <>
    <div className="market-list">
      <div className="market-list-header"><span>Instrument</span><span>Live price</span><span>Daily change</span></div>
      {markets.map(m => <div className="market-row live-market-row clickable-market-row" key={m.symbol} role="button" tabIndex={0} title={'Open ' + m.symbol + ' chart'} onClick={() => onSelectMarket(m.symbol)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectMarket(m.symbol); } }}>
        <div><b>{m.symbol}</b><small>{MARKET_NAMES[m.symbol] || 'Market'}</small></div>
        <span className="live-price">{m.status !== 'unavailable' ? formatPrice(m.price) : 'Unavailable'}</span>
        <span className={m.changePct == null ? 'market-change muted' : m.changePct >= 0 ? 'positive market-change' : 'negative market-change'}>{m.changePct == null ? (m.status === 'closed' ? 'Market closed' : m.status === 'stale' ? 'Stale quote' : '—') : (m.changePct > 0 ? '+' : '') + m.changePct.toFixed(2) + '%'}</span>
      </div>)}
      {loading && markets.length === 0 && <p className="muted watchlist-message">Loading live market quotes…</p>}
      {!loading && markets.length === 0 && <p className="muted watchlist-message">Market data is temporarily unavailable. Please refresh shortly.</p>}
    </div>
    <p className="watchlist-meta">{updatedAt ? 'Updated ' + new Date(updatedAt).toLocaleTimeString() : 'Waiting for market data'} · Market data by BiQuote · {streaming ? 'live tick stream' : 'backup refresh every 30 seconds'}</p>
  </>;
}
function Overview({ onNavigate, onSelectMarket, trades, userId, initialWatchlist }) {
  const [watchlist, setWatchlist] = useState(() => Array.isArray(initialWatchlist) && initialWatchlist.length ? initialWatchlist : ['XAU/USD', 'EUR/USD', 'BTC/USDT']);
  const [watchlistEditorOpen, setWatchlistEditorOpen] = useState(false);
  const [watchlistDraft, setWatchlistDraft] = useState(watchlist);
  const [watchlistSaving, setWatchlistSaving] = useState(false);
  const [watchlistMessage, setWatchlistMessage] = useState('');
  const toggleWatchSymbol = symbol => setWatchlistDraft(current => current.includes(symbol) ? current.filter(item => item !== symbol) : current.length >= 8 ? current : [...current, symbol]);
  const saveWatchlist = async () => {
    setWatchlistSaving(true); setWatchlistMessage('');
    try {
      if (userId) { const { error } = await supabase.auth.updateUser({ data: { homepage_watchlist: watchlistDraft } }); if (error) throw error; }
      try { localStorage.setItem('yujay-home-watchlist-' + (userId || 'guest'), JSON.stringify(watchlistDraft)); } catch {}
      setWatchlist(watchlistDraft); setWatchlistEditorOpen(false); setWatchlistMessage('Your homepage watchlist is saved.');
    } catch (error) { setWatchlistMessage('Could not save your watchlist: ' + (error.message || 'Please try again.')); }
    finally { setWatchlistSaving(false); }
  };
  const [activeSlide, setActiveSlide] = useState(0)
  const slides = [
    { kicker: '01 / MARKET ACCESS', title: 'See the bigger market picture.', description: 'Explore multi-asset markets, interactive charts and a focused workspace built to keep your favourite instruments close.', visual: 'MARKET TERMINAL', route: 'markets', action: 'Explore Nexus Terminal', icon: CandlestickChart, tone: 'market' },
    { kicker: '02 / AI-ASSISTED TRADING', title: 'Meet your strategy-focused AI traders.', description: 'Discover Nexus Scalper, Nexus Swinger and Nexus Day, each designed around a different trading horizon and disciplined signal workflow.', visual: 'NEXUS AI TRADERS', route: 'agents', action: 'Meet the AI traders', icon: Bot, tone: 'agents' },
    { kicker: '03 / LEARN & IMPROVE', title: 'Build knowledge that compounds.', description: 'Explore structured lessons covering forex, crypto, stocks, commodities, market drivers and practical trading skills.', visual: 'NEXUS ACADEMY', route: 'academy', action: 'Explore the Academy', icon: GraduationCap, tone: 'academy' },
    { kicker: '04 / COMMUNITY', title: 'Grow alongside other market thinkers.', description: 'Share ideas, discuss market moves and learn from a community built around thoughtful trading and continuous improvement.', visual: 'NEXUS COMMUNITY', route: 'community', action: 'Discover the community', icon: Users, tone: 'community' },
  ]
  const nextSlide = () => setActiveSlide(index => (index + 1) % slides.length)
  const previousSlide = () => setActiveSlide(index => (index + slides.length - 1) % slides.length)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide(index => (index + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [])

  const CurrentSlideIcon = slides[activeSlide].icon
  return <div className="nexus-home">
    <section className={`nexus-home-slider slide-tone-${slides[activeSlide].tone}`} aria-label="Explore YUJAY Trading Nexus" aria-roledescription="carousel">
      <div className="nexus-home-slider-glow" aria-hidden="true" />
      <div className="nexus-home-slide-copy" key={activeSlide}>
        <div className="nexus-kicker"><span className="nexus-kicker-dot" /> {slides[activeSlide].kicker}</div>
        <h1>{slides[activeSlide].title}</h1>
        <p>{slides[activeSlide].description}</p>
        <div className="nexus-hero-actions">
          <button className="nexus-primary-cta" onClick={() => onNavigate(slides[activeSlide].route)}>{slides[activeSlide].action} <ArrowUpRight size={17} /></button>
        </div>
        <div className="nexus-home-slider-controls" aria-label="Choose a homepage slide">
          <button type="button" className="nexus-slide-arrow" aria-label="Previous slide" onClick={previousSlide}><ChevronRight className="nexus-slide-prev" size={18} /></button>
          {slides.map((slide, index) => <button type="button" key={slide.route} className={activeSlide === index ? 'nexus-slide-dot active' : 'nexus-slide-dot'} aria-label={`Show slide ${index + 1}: ${slide.title}`} aria-pressed={activeSlide === index} onClick={() => setActiveSlide(index)}><span>0{index + 1}</span></button>)}
          <button type="button" className="nexus-slide-arrow" aria-label="Next slide" onClick={nextSlide}><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className={`nexus-home-slide-art art-${slides[activeSlide].tone}`} key={`art-${activeSlide}`} aria-hidden="true">
        <div className="nexus-slide-art-orbit orbit-a" />
        <div className="nexus-slide-art-orbit orbit-b" />
        {activeSlide === 0 && <div className="nexus-candles"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>}
        {activeSlide === 1 && <div className="nexus-robot-rings"><i /><i /><i /></div>}
        {activeSlide === 2 && <div className="nexus-academy-pages"><i /><i /><i /></div>}
        {activeSlide === 3 && <div className="nexus-community-nodes"><i /><i /><i /><i /><i /></div>}
        <div className="nexus-slide-icon-wrap"><CurrentSlideIcon size={activeSlide === 0 ? 76 : 88} strokeWidth={1.35} /></div>
        <span className="nexus-slide-art-label">{slides[activeSlide].visual}</span>
        <span className="nexus-slide-art-index">0{activeSlide + 1}<i />04</span>
      </div>
    </section>

    <section className="nexus-home-watchlist" aria-label="Your market watchlist">
      <div className="nexus-home-watchlist-heading">
        <div><span className="eyebrow">YOUR MARKETS</span><h2>My Watchlist</h2><p>Keep the instruments you follow close at hand.</p></div>
        <button type="button" className="nexus-watchlist-edit" onClick={() => { setWatchlistDraft(watchlist); setWatchlistEditorOpen(true); }}><Plus size={15}/> Customize</button>
      </div>
      <MarketTable onSelectMarket={onSelectMarket} symbols={watchlist} />
      {watchlistMessage && <p className="nexus-watchlist-feedback" role="status">{watchlistMessage}</p>}
      {watchlistEditorOpen && <div className="nexus-watchlist-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setWatchlistEditorOpen(false); }}>
        <div className="nexus-watchlist-dialog" role="dialog" aria-modal="true" aria-labelledby="nexus-watchlist-title">
          <div className="nexus-watchlist-dialog-head"><div><span className="eyebrow">PERSONALIZE HOME</span><h3 id="nexus-watchlist-title">Choose your markets</h3><p>Select up to 8 instruments for your homepage.</p></div><button type="button" aria-label="Close" onClick={() => setWatchlistEditorOpen(false)}><X size={19}/></button></div>
          <div className="nexus-watchlist-options">{WATCHLIST_SYMBOLS.map(symbol => <button type="button" key={symbol} className={watchlistDraft.includes(symbol) ? 'selected' : ''} onClick={() => toggleWatchSymbol(symbol)} aria-pressed={watchlistDraft.includes(symbol)}><span>{symbol}</span><i>{watchlistDraft.includes(symbol) ? '✓' : '+'}</i></button>)}</div>
          <div className="nexus-watchlist-dialog-foot"><span>{watchlistDraft.length} of 8 selected</span><button type="button" className="nexus-primary-cta" disabled={!watchlistDraft.length || watchlistSaving} onClick={saveWatchlist}>{watchlistSaving ? 'Saving…' : 'Save watchlist'}</button></div>
        </div>
      </div>}
    </section>

    <div className="nexus-capability-rail">
      <span>BUILT AROUND YOUR PROCESS</span>
      <div><CandlestickChart size={16} /><b>MARKET ACCESS</b></div><i />
      <div><Bot size={16} /><b>AI INTELLIGENCE</b></div><i />
      <div><ShieldCheck size={16} /><b>RISK DISCIPLINE</b></div><i />
      <div><Users size={16} /><b>GLOBAL COMMUNITY</b></div>
    </div>

    <div className="nexus-bottom-note"><span>YN</span><p>One connected space to <b>analyse</b>, <b>learn</b> and <b>trade with intention.</b></p><button onClick={() => onNavigate('markets')}>Enter the platform <ArrowUpRight size={15} /></button></div>
  </div>
}
function RiskCalculator() {
  const [balance, setBalance] = useState('25')
  const [risk, setRisk] = useState('1')
  const [stop, setStop] = useState('20')
  const [rr, setRr] = useState('2')
  const result = useMemo(() => {
    const b = Number(balance), r = Number(risk), s = Number(stop), reward = Number(rr)
    if (!Number.isFinite(b) || !Number.isFinite(r) || !Number.isFinite(s) || !Number.isFinite(reward) || b <= 0 || r <= 0 || r > 100 || s <= 0 || reward <= 0) return null
    const riskAmount = b * r / 100
    return { riskAmount, illustrativeSize: riskAmount / s, target: riskAmount * reward }
  }, [balance, risk, stop, rr])
  return <section className="panel calculator-panel">
    <span className="eyebrow">TRADING TOOLS / POSITION SIZING</span><h2>Risk calculator</h2>
    <p className="muted">Set your account balance, percentage risk and stop-loss distance before entering a trade.</p>
    <div className="form-grid">
      <label>Account balance (USD)<input inputMode="decimal" type="number" min="0" step="0.01" value={balance} onChange={e => setBalance(e.target.value)} /></label>
      <label>Risk per trade (%)<input inputMode="decimal" type="number" min="0" max="100" step="0.1" value={risk} onChange={e => setRisk(e.target.value)} /></label>
      <label>Stop loss (pips / points)<input inputMode="decimal" type="number" min="0" step="0.1" value={stop} onChange={e => setStop(e.target.value)} /></label>
      <label>Risk-to-reward target (R)<input inputMode="decimal" type="number" min="0" step="0.1" value={rr} onChange={e => setRr(e.target.value)} /></label>
    </div>
    {result ? <div className="result-box">
      <span>Maximum planned loss</span><strong>${result.riskAmount.toFixed(2)}</strong>
      <div className="result-divider"></div>
      <span>Illustrative size (risk amount ÷ stop distance)</span><strong>{result.illustrativeSize.toFixed(5)} units</strong>
      <div className="result-divider"></div>
      <span>Potential target at {Number(rr)}R</span><strong>${result.target.toFixed(2)}</strong>
    </div> : <p className="validation-message">Enter a balance, risk above 0 and no more than 100%, a stop distance and a reward multiple above 0.</p>}
    <p className="disclaimer"><ShieldCheck size={16} /> The size shown is a simplified mathematical estimate, not a broker-ready Forex lot size. Actual lot sizing requires the instrument's contract size, tick/pip value, quote currency and account currency. Confirm all specifications with your broker.</p>
    <div className="example-note"><b>Example:</b> $25 balance × 1% risk = $0.25 maximum planned loss. With a 20-pip stop, the simplified size is 0.0125 units per pip-value unit. This is not a recommendation to place a trade.</div>
  </section>
}

function Journal({ trades, setTrades, userId }) {
  const [symbol, setSymbol] = useState('XAU/USD')
  const [direction, setDirection] = useState('Buy')
  const [result, setResult] = useState('Open')
  const [entry, setEntry] = useState('')
  const [exit, setExit] = useState('')
  const [notes, setNotes] = useState('')
  const [profitLoss, setProfitLoss] = useState('')
  const [accountBalance, setAccountBalance] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [monthCursor, setMonthCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const monthKey = monthCursor.getFullYear() + '-' + String(monthCursor.getMonth() + 1).padStart(2, '0')
  const dayCount = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 0).getDate()
  const firstWeekday = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1).getDay()
  const tradesByDay = trades.reduce((groups, trade) => {
    const key = trade.dateISO || (() => { const parsed = new Date(trade.date); return Number.isNaN(parsed.getTime()) ? '' : [parsed.getFullYear(), String(parsed.getMonth() + 1).padStart(2, '0'), String(parsed.getDate()).padStart(2, '0')].join('-') })()
    if (key) (groups[key] ||= []).push(trade)
    return groups
  }, {})
  const dailySummary = Object.fromEntries(Object.entries(tradesByDay).map(([key, items]) => {
    const known = items.filter(item => item.profitLoss !== null && item.profitLoss !== undefined && item.profitLoss !== '')
    const net = known.reduce((sum, item) => sum + Number(item.profitLoss), 0)
    const oldest = [...items].sort((x, y) => Number(x.id) - Number(y.id)).find(item => item.accountBalance !== null && item.accountBalance !== undefined && item.accountBalance !== '')
    const grossLoss = known.reduce((sum, item) => sum + (Number(item.profitLoss) < 0 ? Math.abs(Number(item.profitLoss)) : 0), 0)
    return [key, { items, net, grossLoss, known: known.length, starting: oldest ? Number(oldest.accountBalance) : null, ending: oldest && known.length ? Number(oldest.accountBalance) + net : null }]
  }))
  const selectedSummary = dailySummary[selectedDate]
  const money = value => '$' + Number(value).toFixed(2)
  function addTrade(e) {
    e.preventDefault()
    const now = new Date()
    const item = { id: Date.now(), symbol, direction, result, entry, exit, notes: notes.trim(), date: now.toLocaleDateString(), dateISO: [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-'), profitLoss: profitLoss === '' ? null : result === 'Loss' ? -Math.abs(Number(profitLoss)) : result === 'Win' ? Math.abs(Number(profitLoss)) : Number(profitLoss), accountBalance: accountBalance === '' ? null : Number(accountBalance) }
    setTrades(current => [item, ...current])
    setNotes(''); setEntry(''); setExit(''); setProfitLoss(''); setAccountBalance('')
  }
  async function removeTrade(id) {
    if (!window.confirm('Delete this journal entry?')) return
    const { error } = await supabase.from('journal_entries').delete()
      .eq('user_id', userId).eq('client_entry_id', Number(id))
    if (error) {
      window.alert('Could not delete this entry from your online journal: ' + error.message)
      return
    }
    setTrades(current => current.filter(t => t.id !== id))
  }
  return <section className="panel">
    <span className="eyebrow">PROCESS & REVIEW</span><h2>Trading journal</h2>
    <p className="muted">Your journal entries are synced securely to your account and available when you sign in on another device.</p>
    <form className="journal-form" onSubmit={addTrade}>
      <label>Instrument<select value={symbol} onChange={e => setSymbol(e.target.value)}>{instruments.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Direction<select value={direction} onChange={e => setDirection(e.target.value)}><option>Buy</option><option>Sell</option></select></label>
      <label>Outcome<select value={result} onChange={e => setResult(e.target.value)}><option>Open</option><option>Win</option><option>Loss</option><option>Break-even</option></select></label>
      <label>Entry price (optional)<input value={entry} onChange={e => setEntry(e.target.value)} placeholder="e.g. 2650.50" /></label>
      <label>Exit price (optional)<input value={exit} onChange={e => setExit(e.target.value)} placeholder="e.g. 2660.00" /></label>
      <label>Profit / loss (USD)<input type="number" step="0.01" value={profitLoss} onChange={e => setProfitLoss(e.target.value)} placeholder="Win: 5.00 · Loss: -2.00" /></label>
      <label>Account balance before trade (USD)<input type="number" min="0" step="0.01" value={accountBalance} onChange={e => setAccountBalance(e.target.value)} placeholder="e.g. 25.00" /></label>
      <label className="full-field">Notes<textarea rows="3" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Setup, entry reason, stop-loss, emotions and lesson learned..." /></label>
      <button className="primary-button" type="submit"><Plus size={17} /> Save journal entry</button>
    </form>
    <SectionTitle eyebrow="MONTHLY PERFORMANCE" title="Trading calendar"><span className="count-pill">{trades.length} trades</span></SectionTitle>
    <div className="journal-calendar">
      <div className="calendar-toolbar"><button type="button" className="assistant-tool-button" onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}>‹</button><b>{monthCursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button type="button" className="assistant-tool-button" onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}>›</button></div>
      <div className="calendar-grid calendar-weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => <span key={day}>{day}</span>)}</div>
      <div className="calendar-grid">{Array.from({ length: firstWeekday }, (_, i) => <span className="calendar-blank" key={'blank-' + i} />)}{Array.from({ length: dayCount }, (_, i) => {
        const day = i + 1; const key = monthKey + '-' + String(day).padStart(2, '0'); const summary = dailySummary[key]; const value = summary?.known ? summary.net : null;
        const tone = value === null ? 'neutral' : value > 0 ? 'win' : value < 0 ? 'loss' : 'neutral';
        return <button type="button" key={key} onClick={() => setSelectedDate(key)} className={'calendar-day ' + tone + (selectedDate === key ? ' selected' : '') + (summary ? ' has-trades' : '')}><span>{day}</span><strong>{value === null ? (summary ? '—' : '') : (value > 0 ? '+' : '') + money(value)}</strong>{summary && <small>{summary.items.length} trade{summary.items.length === 1 ? '' : 's'}</small>}</button>
      })}</div>
      <div className="calendar-legend"><span className="legend-win">+ Profit</span><span className="legend-loss">− Loss</span><span className="legend-neutral">0 / No P&amp;L</span></div>
    </div>
    {selectedDate && <div className="day-detail-panel"><div className="day-detail-heading"><div><span className="eyebrow">DAILY BREAKDOWN</span><h3>{new Date(selectedDate + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3></div><button type="button" className="assistant-tool-button" onClick={() => setSelectedDate('')}>Close</button></div>{selectedSummary ? <><div className="day-balance-grid"><div><small>Starting balance</small><b>{selectedSummary.starting === null ? 'Not recorded' : money(selectedSummary.starting)}</b></div><div><small>Daily profit / loss</small><b className={selectedSummary.known && selectedSummary.net > 0 ? 'positive' : selectedSummary.known && selectedSummary.net < 0 ? 'negative' : 'neutral-value'}>{selectedSummary.known ? (selectedSummary.net > 0 ? '+' : '') + money(selectedSummary.net) : 'Not recorded'}</b></div><div><small>Amount lost</small><b className="negative">{selectedSummary.known ? money(selectedSummary.grossLoss) : 'Not recorded'}</b></div><div><small>Closing balance</small><b>{selectedSummary.ending === null ? 'Not available' : money(selectedSummary.ending)}</b></div></div><div className="day-trade-list">{selectedSummary.items.map(trade => <article key={trade.id}><div><b>{trade.symbol} · {trade.direction}</b><small>{trade.result} · {trade.entry ? 'Entry ' + trade.entry : 'Entry not recorded'}{trade.exit ? ' · Exit ' + trade.exit : ''}</small></div><strong className={Number(trade.profitLoss) > 0 ? 'positive' : Number(trade.profitLoss) < 0 ? 'negative' : 'neutral-value'}>{trade.profitLoss == null ? 'P/L not recorded' : (Number(trade.profitLoss) > 0 ? '+' : '') + money(trade.profitLoss)}</strong>{trade.notes && <p>{trade.notes}</p>}</article>)}</div></> : <p className="muted">No trades were recorded on this date.</p>}</div>}
    {trades.length === 0 ? <div className="empty-state">No journal entries yet. Save your first trade above.</div> : <div className="journal-list">{trades.map(t => <article className="journal-entry" key={t.id}>
      <div className="entry-main"><b>{t.symbol} · {t.direction}</b><small>{t.date}{t.entry ? ' · Entry ' + t.entry : ''}{t.exit ? ' · Exit ' + t.exit : ''}{t.profitLoss != null ? ' · P/L ' + (Number(t.profitLoss) > 0 ? '+' : '') + money(t.profitLoss) : ''}</small></div>
      <div className="entry-actions"><span className={'status status-' + t.result.toLowerCase().replace('-', '')}>{t.result}</span><button className="icon-button" onClick={() => removeTrade(t.id)} aria-label="Delete entry"><Trash2 size={15} /></button></div>
      {t.notes && <p>{t.notes}</p>}
    </article>)}</div>}
  </section>
}

function Analysis() {
  const [instrument, setInstrument] = useState('XAU/USD')
  const [trend, setTrend] = useState('Not assessed')
  const [bias, setBias] = useState('Wait')
  const [levels, setLevels] = useState('')
  const [setup, setSetup] = useState('')
  return <section className="panel">
    <span className="eyebrow">PLAN BEFORE EXECUTION</span><h2>Market analysis workspace</h2>
    <p className="muted">A manual planning worksheet. Use Market watch for live quotes and charts.</p>
    <div className="form-grid">
      <label>Instrument<select value={instrument} onChange={e => setInstrument(e.target.value)}>{instruments.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Market structure<select value={trend} onChange={e => setTrend(e.target.value)}><option>Not assessed</option><option>Uptrend</option><option>Downtrend</option><option>Range</option></select></label>
      <label>Current bias<select value={bias} onChange={e => setBias(e.target.value)}><option>Wait</option><option>Bullish</option><option>Bearish</option><option>Neutral</option></select></label>
      <label>Key levels / zones<input value={levels} onChange={e => setLevels(e.target.value)} placeholder="Support, resistance, demand..." /></label>
      <label className="full-field">Setup and confirmation<textarea rows="4" value={setup} onChange={e => setSetup(e.target.value)} placeholder="Describe the setup, confirmation, invalidation and risk..." /></label>
    </div>
    <div className="analysis-summary"><b>Analysis checklist</b><p>{instrument} · Structure: {trend} · Bias: {bias}</p><p>Levels: {levels || 'Not entered'}</p><p>Setup: {setup || 'Not entered'}</p><small>This worksheet does not generate a signal or verify market conditions.</small></div>
  </section>
}

function MT5Connection({ accessToken }) {
  const [pairingCode, setPairingCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [statusLoading, setStatusLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Read the latest Supabase session at request time. The parent React state can
  // briefly lag behind Supabase's persisted session after a refresh or deployment.
  async function getCurrentAccessToken() {
    const current = await supabase.auth.getSession();
    if (current.error) throw current.error;
    if (current.data?.session?.access_token) return current.data.session.access_token;

    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.error) throw refreshed.error;
    const token = refreshed.data?.session?.access_token || accessToken;
    if (!token) throw new Error('Your YUJAY login session could not be read. Refresh the page and try again.');
    return token;
  }

  async function loadStatus() {
    setStatusLoading(true);
    setError('');
    try {
      const token = await getCurrentAccessToken();
      const response = await fetch('/api/mt5/status', {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        cache: 'no-store'
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load MT5 connection status.');
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch (err) {
      setError(err.message || 'Could not load MT5 connection status.');
    } finally {
      setStatusLoading(false);
    }
  }

  async function createPairingCode() {
    setCreating(true);
    setError('');
    setNotice('');
    setPairingCode('');
    setExpiresAt(null);
    try {
      const token = await getCurrentAccessToken();
      const response = await fetch('/api/mt5/pairing/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
          Accept: 'application/json'
        },
        body: JSON.stringify({})
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not create a pairing code.');
      if (!data.code) throw new Error('The server did not return a pairing code.');
      setPairingCode(data.code);
      setExpiresAt(Date.now() + (Number(data.expiresInSeconds) || 300) * 1000);
      setNotice('Pairing code created. Enter it in the UJ Nexus Engine EA Inputs in MT5.');
    } catch (err) {
      setError(err.message || 'Could not create a pairing code.');
    } finally {
      setCreating(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  const connectedCount = sessions.filter(item => item.connected).length;
  return <section className="panel mt5-connection-panel">
    <div className="mt5-hero">
      <div className="mt5-hero-icon"><Cable size={25} /></div>
      <div>
        <span className="eyebrow">PLATFORM BRIDGE</span>
        <h2>MetaTrader 5 connection</h2>
        <p>Pair your MT5 terminal with your YUJAY account using a short-lived one-time code.</p>
      </div>
    </div>

    <div className="mt5-status-card">
      <div>
        <span className="mt5-label">CONNECTION STATUS</span>
        <strong className={connectedCount ? 'mt5-status-online' : 'mt5-status-offline'}>
          <span className="mt5-status-dot" />{connectedCount ? 'Terminal connected' : 'Not connected yet'}
        </strong>
        <small>{connectedCount ? connectedCount + ' active terminal connection(s)' : 'Generate a pairing code to connect your terminal.'}</small>
      </div>
      <button type="button" className="secondary-button" onClick={loadStatus} disabled={statusLoading}>
        {statusLoading ? 'Checking…' : 'Refresh status'}
      </button>
    </div>

    <div className="mt5-pair-card">
      <span className="eyebrow">STEP 1 · GENERATE A CODE</span>
      <h3>Create a secure pairing code</h3>
      <p>The code is valid for five minutes and can be used once. Generate it only when MT5 is ready for pairing.</p>
      <button type="button" className="primary-button" onClick={createPairingCode} disabled={creating}>
        {creating ? 'Generating…' : 'Generate Pairing Code'}
      </button>
      {pairingCode && <div className="mt5-code-box">
        <span>YOUR ONE-TIME PAIRING CODE</span>
        <strong>{pairingCode}</strong>
        <small>{expiresAt && expiresAt > Date.now() ? 'Expires in up to five minutes. Keep this code private.' : 'This code may have expired. Generate a new one if needed.'}</small>
        <button type="button" className="secondary-button" onClick={() => { navigator.clipboard?.writeText(pairingCode).then(() => setNotice('Pairing code copied.')).catch(() => setNotice('Select and copy the code manually.')); }}>Copy code</button>
      </div>}
    </div>

    {notice && <p className="mt5-feedback mt5-feedback-success" role="status">{notice}</p>}
    {error && <p className="mt5-feedback mt5-feedback-error" role="alert">{error}</p>}

    <div className="mt5-instructions">
      <span className="eyebrow">STEP 2 · PAIR YOUR MT5 TERMINAL</span>
      <ol>
        <li>In MT5, open the chart where you want the connector to run.</li>
        <li>Drag <b>UJ Nexus Engine</b> from Navigator → Expert Advisors onto the chart.</li>
        <li>In the EA Inputs, paste the pairing code into <b>PairingCode</b>.</li>
        <li>Confirm the server URL is <code>https://yujay-trading-nexus.onrender.com</code>, then press OK.</li>
      </ol>
      <p className="mt5-safety-note"><ShieldCheck size={16} /> This connector currently reports account connectivity only. Automated order execution is disabled. Use a demo account for initial connection checks.</p>
    </div>

    {sessions.length > 0 && <div className="mt5-session-list">
      <div className="module-section-title"><h3>Paired terminals</h3><span>{sessions.length} recorded</span></div>
      {sessions.map((session, index) => <article key={index}>
        <span className={'mt5-session-indicator ' + (session.connected ? 'online' : '')} />
        <div className="mt5-session-details">
          <b>{session.brokerServer || 'Broker not reported'}</b>
          <small>Account {session.accountLogin || '—'} · {(session.environment || 'unknown').toUpperCase()} · {session.lastSeenAt ? 'Last seen ' + new Date(session.lastSeenAt).toLocaleString() : 'Waiting for first heartbeat'}</small>
          {session.account && <div className="mt5-account-snapshot">
            <span>Balance <b>{session.account.balance != null ? Number(session.account.balance).toFixed(2) + ' ' + (session.account.currency || '') : '—'}</b></span>
            <span>Equity <b>{session.account.equity != null ? Number(session.account.equity).toFixed(2) + ' ' + (session.account.currency || '') : '—'}</b></span>
            <span>Free margin <b>{session.account.freeMargin != null ? Number(session.account.freeMargin).toFixed(2) : '—'}</b></span>
            <span>Margin level <b>{session.account.marginLevel != null ? Number(session.account.marginLevel).toFixed(2) + '%' : '—'}</b></span>
          </div>}
        </div>
        <strong>{session.connected ? 'Connected' : 'Offline'}</strong>
      </article>)}
    </div>}

    <p className="mt5-disclaimer">Pairing codes and terminal connection records are stored in Supabase. Automated order execution remains disabled.</p>
  </section>
}

function App() {
  const [active, setActive] = useState(() => ['/feed', '/community'].includes(window.location.pathname) ? 'community' : 'overview')
  useEffect(() => {
    const syncRoute = () => {
      const path = window.location.pathname
      setActive(path === '/feed' || path === '/community' ? 'community' : 'overview')
    }
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])
  useEffect(() => {
    const target = active === 'community' ? '/feed' : '/'
    if (window.location.pathname !== target) window.history.replaceState({}, '', target)
  }, [active])
  const [selectedMarket, setSelectedMarket] = useState('EUR/USD')
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [trades, setTrades] = useState([])
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [journalReady, setJournalReady] = useState(false)
  const [journalOwnerId, setJournalOwnerId] = useState(null)
  const [accountMessage, setAccountMessage] = useState('')
  const [assistantQuestion, setAssistantQuestion] = useState('')
  const [assistantInstrument, setAssistantInstrument] = useState('XAU/USD')
  const [assistantInterval, setAssistantInterval] = useState('1h')
  const [assistantMessages, setAssistantMessages] = useState([])
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [assistantError, setAssistantError] = useState('')
  const [assistantExpanded, setAssistantExpanded] = useState(false)
  const [liveVoiceState, setLiveVoiceState] = useState('idle')
  const [showWelcome, setShowWelcome] = useState(true)
  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return
      if (error) setAccountMessage(error.message)
      setUser(data?.session?.user ?? null)
      setAccessToken(data?.session?.access_token ?? null)
      setAuthReady(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAccessToken(session?.access_token ?? null)
      setAuthReady(true)
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    const welcomeTimer = window.setTimeout(() => setShowWelcome(false), 10000)
    return () => window.clearTimeout(welcomeTimer)
  }, [])

  useEffect(() => {
    if (!user) {
      setTrades([])
      setJournalReady(false)
      setJournalOwnerId(null)
      return
    }
    let alive = true
    setJournalReady(false)
    setJournalOwnerId(null)
    setAccountMessage('')
    ;(async () => {
      const { data, error } = await supabase.from('journal_entries')
        .select('*').eq('user_id', user.id).order('trade_date', { ascending: false }).order('created_at', { ascending: false })
      if (error) throw error
      let rows = data || []
      if (rows.length === 0) {
        let legacy = []
        try { legacy = JSON.parse(localStorage.getItem('yujay-trading-journal-v1') || '[]') } catch { legacy = [] }
        if (Array.isArray(legacy) && legacy.length) {
          const migrated = legacy.map(item => ({
            user_id: user.id,
            client_entry_id: Number(item.id),
            trade_date: item.dateISO || new Date(item.date || Date.now()).toISOString().slice(0, 10),
            symbol: item.symbol || 'XAU/USD',
            direction: item.direction || 'Buy',
            outcome: item.result || 'Open',
            entry_price: item.entry ?? null,
            exit_price: item.exit ?? null,
            notes: item.notes || '',
            profit_loss: item.profitLoss === '' ? null : item.profitLoss,
            account_balance: item.accountBalance === '' ? null : item.accountBalance
          }))
          const { error: migrateError } = await supabase.from('journal_entries').upsert(migrated, { onConflict: 'user_id,client_entry_id' })
          if (migrateError) throw migrateError
          const { data: refreshed, error: refreshError } = await supabase.from('journal_entries')
            .select('*').eq('user_id', user.id).order('trade_date', { ascending: false }).order('created_at', { ascending: false })
          if (refreshError) throw refreshError
          rows = refreshed || []
          localStorage.removeItem('yujay-trading-journal-v1')
        }
      }
      if (!alive) return
      const mapped = rows.map(row => ({
        id: Number(row.client_entry_id || new Date(row.created_at).getTime()),
        symbol: row.symbol, direction: row.direction, result: row.outcome,
        entry: row.entry_price || '', exit: row.exit_price || '', notes: row.notes || '',
        dateISO: row.trade_date,
        date: new Date(row.trade_date + 'T12:00:00').toLocaleDateString(),
        profitLoss: row.profit_loss == null ? null : Number(row.profit_loss),
        accountBalance: row.account_balance == null ? null : Number(row.account_balance)
      }))
      setTrades(mapped)
      setJournalOwnerId(user.id)
      setJournalReady(true)
    })().catch(error => {
      if (alive) {
        setAccountMessage('Could not load your online trading journal: ' + error.message)
        setJournalReady(true)
      }
    })
    return () => { alive = false }
  }, [user?.id])

  useEffect(() => {
    if (!user || !journalReady || journalOwnerId !== user.id) return
    try { localStorage.setItem('yujay-trading-journal-v1:' + user.id, JSON.stringify(trades)) } catch { /* storage may be unavailable */ }
    const records = trades.map(item => ({
      user_id: user.id,
      client_entry_id: Number(item.id),
      trade_date: item.dateISO || new Date(item.date || Date.now()).toISOString().slice(0, 10),
      symbol: item.symbol || 'XAU/USD',
      direction: item.direction || 'Buy',
      outcome: item.result || 'Open',
      entry_price: item.entry || null,
      exit_price: item.exit || null,
      notes: item.notes || '',
      profit_loss: item.profitLoss === '' ? null : item.profitLoss,
      account_balance: item.accountBalance === '' ? null : item.accountBalance,
      updated_at: new Date().toISOString()
    }))
    if (records.length) {
      supabase.from('journal_entries').upsert(records, { onConflict: 'user_id,client_entry_id' })
        .then(({ error }) => { if (error) setAccountMessage('Journal sync issue: ' + error.message) })
    }
  }, [trades, user?.id, journalReady, journalOwnerId])
  const current = navigation.find(n => n.id === active)
  function navigate(id) { setActive(id); setMenuOpen(false) }
  function openMarketChart(symbol) { setSelectedMarket(symbol); navigate('markets') }
  async function askAssistant(message) {
    const prompt = String(message || '').trim()
    if (!prompt || assistantLoading) return
    const previous = assistantMessages
    setAssistantMessages(current => [...current, { role: 'user', text: prompt }])
    setAssistantQuestion('')
    setAssistantError('')
    setAssistantLoading(true)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken },
        body: JSON.stringify({
          message: prompt,
          instrument: assistantInstrument,
          interval: assistantInterval,
          history: previous.map(item => ({ role: item.role === 'assistant' ? 'model' : 'user', text: item.text }))
        })
      })
      const responseText = await response.text()
      let data = {}
      if (responseText.trim()) {
        try { data = JSON.parse(responseText) }
        catch { throw new Error(`The AI server returned an unreadable response (HTTP ${response.status}). Please check the server terminal for details.`) }
      }
      if (!response.ok) throw new Error(data.error || `The AI request failed (HTTP ${response.status}).`)
      if (!data.answer) throw new Error(data.error || 'The AI server returned an empty answer. Please check the server terminal for details.')
      setAssistantMessages(current => [...current, { role: 'assistant', text: data.answer }])
    } catch (error) {
      setAssistantError(error.message || 'Could not connect to the AI service.')
    } finally {
      setAssistantLoading(false)
    }
  }
  async function sendAssistantMessage(event) {
    event.preventDefault()
    await askAssistant(assistantQuestion)
  }
  if (!authReady) return <>{showWelcome && <WelcomeSplash />}<div className="auth-loading">Loading YUJAY Trading Nexus…</div></>
  if (!user) return <>
    <Auth message={accountMessage} />
    {showWelcome && <WelcomeSplash />}
  </>

  return <div className="app-shell">
    {showWelcome && <WelcomeSplash />}

    <aside className={'sidebar ' + (menuOpen ? 'sidebar-open' : '')}>
      <div className="brand"><img className="brand-full-logo" src="/logo.webp" alt="YUJAY Nexus" /><button type="button" className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{navigation.map(item => { const Icon = item.icon; return <button key={item.id} className={'nav-item ' + (active === item.id ? 'active' : '')} onClick={() => navigate(item.id)}><Icon size={18} /><span>{item.label}</span></button> })}</nav>
      <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={17} /><span>Risk-aware trading<br /><small>Plan before you trade.</small></span></div><small className="version">YUJAY Trading Nexus · v2.0</small></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <main className="main-area">
      <header className="topbar"><button type="button" className="menu-button" onClick={() => setMenuOpen(open => !open)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}><Menu /></button><div className="breadcrumb">Workspace <span>/</span> {current?.label}</div><div className="account-actions">
        <button type="button" className="profile-trigger" aria-label="Open account menu" aria-expanded={profileOpen} onClick={() => setProfileOpen(open => !open)}>
          {user.user_metadata?.avatar_url || user.user_metadata?.picture
            ? <img className="profile-avatar" src={user.user_metadata.avatar_url || user.user_metadata.picture} alt="" referrerPolicy="no-referrer" />
            : <span className="profile-avatar profile-avatar-fallback"><UserRound size={19} /></span>}
          <span className="profile-trigger-label">My account</span><ChevronDown size={15} />
        </button>
        {profileOpen && <div className="profile-menu" role="dialog" aria-label="Account information">
          <div className="profile-menu-heading">
            {user.user_metadata?.avatar_url || user.user_metadata?.picture
              ? <img className="profile-avatar profile-avatar-large" src={user.user_metadata.avatar_url || user.user_metadata.picture} alt="" referrerPolicy="no-referrer" />
              : <span className="profile-avatar profile-avatar-large profile-avatar-fallback"><UserRound size={23} /></span>}
            <div><b>{user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name || 'Your account'}</b><small>Signed-in account</small></div>
          </div>
          <div className="profile-details">
            <div><UserRound size={15} /><span><small>Name</small><b>{user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name || 'Not provided'}</b></span></div>
            <div><Mail size={15} /><span><small>Email address</small><b>{user.email || 'Not available'}</b></span></div>
          </div>
          <button type="button" className="profile-signout" onClick={async () => { setProfileOpen(false); try { const { error } = await supabase.auth.signOut(); if (error) throw error; setTrades([]); } catch (error) { setAccountMessage("Sign out failed: " + (error.message || "Please try again.")); } }}><LogOut size={16} /> Sign out</button>
        </div>}
      </div></header>
      {accountMessage && <div className="account-notice" role="status">{accountMessage}</div>}
      <div className="page-content">
        {active === 'overview' && <Overview onNavigate={navigate} onSelectMarket={openMarketChart} trades={trades} userId={user?.id} initialWatchlist={user?.user_metadata?.homepage_watchlist} />}
        {active === 'risk' && <RiskCalculator />}
        {active === 'planner' && <TradePlanner userId={user.id} />}
        {active === 'journal' && <Journal trades={trades} setTrades={setTrades} userId={user.id} />}
        {active === 'analysis' && <Analysis />}
        {active === 'markets' && <MarketWorkspace selectedSymbol={selectedMarket} />}
        {active === 'agents' && <NexusAgents />}
        {active === 'mt5' && <MT5Connection accessToken={accessToken} />}
        {active === 'assistant' && <section className={"panel assistant-panel " + (assistantExpanded ? "assistant-expanded" : "")}>
          <div className="assistant-heading">
            <div><span className="eyebrow">AI WORKSPACE</span><h2>YUJAY Trading Assistant</h2></div>
            <div className="assistant-actions">
              {assistantExpanded
                ? <button type="button" className="assistant-tool-button" onClick={() => setAssistantExpanded(false)}>← Back</button>
                : <button type="button" className="assistant-tool-button" onClick={() => setAssistantExpanded(true)}>⛶ Expand chat</button>}
              <button type="button" className="assistant-tool-button clear" onClick={() => { setAssistantMessages([]); setAssistantError(''); setAssistantQuestion(''); }}>Clear chat</button>
            </div>
          </div>
          <p className="muted">Ask trading questions, explore strategies and request current-market analysis. YUJAY retrieves fresh BiQuote candles for the instrument and timeframe requested in each message.</p>
          <div className="assistant-controls">
            <label className="assistant-instrument">Selected instrument
              <select value={assistantInstrument} onChange={e => { setAssistantInstrument(e.target.value); }}>{instruments.map(x => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="assistant-instrument">Timeframe
              <select value={assistantInterval} onChange={e => { setAssistantInterval(e.target.value); }}>
                <option value="1m">1 minute</option><option value="5m">5 minutes</option><option value="15m">15 minutes</option><option value="30m">30 minutes</option><option value="1h">1 hour</option><option value="4h">4 hours</option><option value="1d">1 day</option>
              </select>
            </label>
          </div>
          <div className="assistant-conversation" aria-live="polite">
            {assistantMessages.length === 0 && <div className="assistant-empty"><Bot size={25} /><b>What would you like to learn or analyse?</b><span>Try: “Explain how to identify a false breakout on XAU/USD.”</span></div>}
            {assistantMessages.map((item, index) => {
              const decision = item.role === 'assistant' ? item.text.match(/TRADE DECISION:\s*(BUY|SELL|WAIT|NO TRADE)/i) : null;
              return <div key={index} className={'assistant-message-row ' + item.role + (liveVoiceState === 'speaking' && item.role === 'assistant' && index === assistantMessages.length - 1 ? ' is-speaking' : '')}>
                <article className={'assistant-message ' + item.role}>
                  <b>{item.role === 'user' ? 'You' : 'YUJAY AI'}</b>
                  <p>{item.text}</p>
                </article>
                {decision && <div className={'assistant-decision decision-' + decision[1].toLowerCase().replace(' ', '-')}>TRADE DECISION · {decision[1].toUpperCase()}</div>}
              </div>;
            })}
            {assistantLoading && <div className="assistant-thinking">YUJAY AI is thinking…</div>}
          </div>
          {assistantError && <p className="assistant-error" role="alert">{assistantError}</p>}
          <form className="assistant-compose" onSubmit={sendAssistantMessage}>
            <label className="assistant-label">Your question<textarea rows="3" value={assistantQuestion} onChange={e => setAssistantQuestion(e.target.value)} maxLength={4000} placeholder="Ask about trading, technical analysis or risk management…" /></label>
            <div className="assistant-compose-actions">
              <NexusLiveVoice
                accessToken={accessToken}
                instrument={assistantInstrument}
                interval={assistantInterval}
                onTranscript={(role, text) => setAssistantMessages(current => {
                  const last = current[current.length - 1]
                  if (last?.role === role) return [...current.slice(0, -1), { ...last, text: last.text + text }]
                  return [...current, { role, text }]
                })}
                onState={setLiveVoiceState}
                onError={message => setAssistantError(message)}
              />
              <button className="primary-button" type="submit" disabled={!assistantQuestion.trim() || assistantLoading}>{assistantLoading ? 'Sending…' : 'Send to AI'} <ChevronRight size={16} /></button>
            </div>
          </form>
          <p className="disclaimer"><ShieldCheck size={16} /> Educational use only. Market data is indicative and may differ from your broker. Verify prices before trading. Trading involves risk.</p>
        </section>}
        {active === 'academy' && <Academy />}
        {active === 'performance' && <PerformanceCentre trades={trades} />}
        {active === 'calendar' && <EconomicCalendar />}
        {active === 'brokers' && <BrokerDirectory />}
        {active === 'community' && <CommunitySection user={user} />}
        {active === 'security' && <SecurityCentre user={user} />}
        {active === 'settings' && <SettingsCentre user={user} />}
        {active === 'help' && <HelpLegal />}
        <footer className="page-footer">YUJAY Trading Nexus 2.0 <span>•</span> Educational tools, not financial advice. Trading involves risk.</footer>
      </div>
    </main>
  </div>
}

export default App
