import { useEffect, useMemo, useRef, useState } from 'react';
import { MARKET_GROUPS, getMarketSymbols } from './marketData.js';
import MarketChart from './MarketChart.jsx';
import { Star, Plus, X, ChevronRight } from 'lucide-react';

const BIQUOTE_SYMBOLS = { 'BTC/USDT':'BTCUSD', 'ETH/USDT':'ETHUSD', 'SOL/USDT':'SOLUSD' };
const candleCache = new Map();
const CANDLE_CACHE_TTL = 30_000;
const WATCHLIST_KEY = 'yujay-nexus-watchlist-v1';
const ALL_SYMBOLS = Object.values(MARKET_GROUPS).flat();
const DEFAULT_WATCHLIST = ['EUR/USD', 'GBP/USD', 'XAU/USD', 'BTC/USDT'];
const ALERTS_KEY = 'yujay-nexus-price-alerts-v1';
function readPriceAlerts() {
  try {
    const saved = JSON.parse(localStorage.getItem(ALERTS_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(item => item && ALL_SYMBOLS.includes(item.symbol) && ['above', 'below'].includes(item.direction) && Number.isFinite(Number(item.target))).slice(0, 30) : [];
  } catch { return []; }
}

function readWatchlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(WATCHLIST_KEY) || 'null');
    return Array.isArray(saved) ? saved.filter(item => ALL_SYMBOLS.includes(item)).slice(0, 20) : DEFAULT_WATCHLIST;
  } catch { return DEFAULT_WATCHLIST; }
}

const TRADINGVIEW_SYMBOLS = {
  Forex: {
    'EUR/USD': 'FX:EURUSD',
    'GBP/USD': 'FX:GBPUSD',
    'USD/JPY': 'FX:USDJPY',
    'AUD/USD': 'FX:AUDUSD',
    'USD/CHF': 'FX:USDCHF',
    'USD/CAD': 'FX:USDCAD',
    'NZD/USD': 'FX:NZDUSD',
    'EUR/GBP': 'FX:EURGBP',
    'EUR/JPY': 'FX:EURJPY',
    'GBP/JPY': 'FX:GBPJPY',
    'AUD/JPY': 'FX:AUDJPY',
    'EUR/AUD': 'FX:EURAUD',
    'GBP/AUD': 'FX:GBPAUD',
    'USD/SGD': 'FX:USDSGD',
  },
  Crypto: {
    'BTC/USDT': 'BINANCE:BTCUSDT',
    'ETH/USDT': 'BINANCE:ETHUSDT',
    'SOL/USDT': 'BINANCE:SOLUSDT',
  },
  Metals: { 'XAU/USD': 'OANDA:XAUUSD', 'XAG/USD': 'OANDA:XAGUSD' },
  Indices: {
    US500: 'CAPITALCOM:US500',
    US100: 'CAPITALCOM:US100',
    US30: 'CAPITALCOM:US30',
    UK100: 'CAPITALCOM:UK100',
    GER40: 'CAPITALCOM:DE40',
  },
  Stocks: {
    AAPL: 'NASDAQ:AAPL',
    MSFT: 'NASDAQ:MSFT',
    NVDA: 'NASDAQ:NVDA',
    AMZN: 'NASDAQ:AMZN',
    TSLA: 'NASDAQ:TSLA',
  },
};

const DEFAULT_TIMEFRAME_VALUES = { '15m':'15', '1H':'60', '4H':'240', '1D':'D', '1W':'W' };
function readDefaultTimeframe() {
  try {
    const preferences = JSON.parse(localStorage.getItem('yujay-nexus-preferences-v1') || '{}');
    return DEFAULT_TIMEFRAME_VALUES[preferences.defaultTimeframe] || '60';
  } catch { return '60'; }
}

export default function MarketWorkspace({ selectedSymbol }) {
  const [group, setGroup] = useState('Forex');
  const [symbol, setSymbol] = useState('EUR/USD');
  const [dataStatus, setDataStatus] = useState('checking');
  const [candleInfo, setCandleInfo] = useState(null);
  const [chartExpanded, setChartExpanded] = useState(false);
  const [timeframe, setTimeframe] = useState(readDefaultTimeframe);
  const [watchlist, setWatchlist] = useState(readWatchlist);
  const [watchlistExpanded, setWatchlistExpanded] = useState(false);
  const [watchlistChoice, setWatchlistChoice] = useState('');
  const [priceAlerts, setPriceAlerts] = useState(readPriceAlerts);
  const [alertDirection, setAlertDirection] = useState('above');
  const [alertTarget, setAlertTarget] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const notifiedIds = useRef(new Set());
  const symbols = useMemo(() => getMarketSymbols(group), [group]);
  const tradingViewSymbol = TRADINGVIEW_SYMBOLS[group]?.[symbol] || null;

  useEffect(() => {
    if (!selectedSymbol) return;
    const matchingGroup = Object.keys(MARKET_GROUPS).find(name => MARKET_GROUPS[name].includes(selectedSymbol));
    if (matchingGroup) {
      setGroup(matchingGroup);
      setSymbol(selectedSymbol);
    }
  }, [selectedSymbol]);

  useEffect(() => {
    if (!chartExpanded) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = event => {
      if (event.key === 'Escape') setChartExpanded(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [chartExpanded]);

  useEffect(() => {
    const controller = new AbortController();
    setDataStatus('checking');
    setCandleInfo(null);
    const providerSymbol = BIQUOTE_SYMBOLS[symbol] || symbol.replace(/[^A-Z0-9]/g, '');
    const cacheKey = providerSymbol + ':1h:100';
    const cached = candleCache.get(cacheKey);
    if (cached && Date.now() - cached.savedAt < CANDLE_CACHE_TTL) {
      setCandleInfo(cached.info);
      setDataStatus(cached.info.count ? 'connected' : 'unavailable');
      return () => controller.abort();
    }
    const params = new URLSearchParams({ interval: '1h', limit: '100' });
    fetch('https://biquote.io/api/' + encodeURIComponent(providerSymbol) + '/ohlc?' + params.toString(), { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async response => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.message || payload.error || 'Market data unavailable');
        return payload;
      })
      .then(payload => {
        const bars = Array.isArray(payload.bars) ? payload.bars : [];
        const info = { count: bars.length, latest: bars[0] || null };
        candleCache.set(cacheKey, { info, savedAt: Date.now() });
        setCandleInfo(info);
        setDataStatus(bars.length ? 'connected' : 'unavailable');
      })
      .catch(error => {
        if (error.name !== 'AbortError') setDataStatus('unavailable');
      });
    return () => controller.abort();
  }, [symbol]);

  function savePriceAlerts(next) {
    setPriceAlerts(next);
    try { localStorage.setItem(ALERTS_KEY, JSON.stringify(next)); } catch { setAlertMessage('Browser storage is unavailable. Alerts may not be saved.'); }
  }

  function addPriceAlert() {
    const target = Number(alertTarget);
    if (!Number.isFinite(target) || target <= 0) { setAlertMessage('Enter a valid target price greater than zero.'); return; }
    if (priceAlerts.length >= 30) { setAlertMessage('You can save up to 30 price alerts.'); return; }
    savePriceAlerts([...priceAlerts, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, symbol, direction: alertDirection, target, createdAt: new Date().toISOString(), triggeredAt: null }]);
    setAlertTarget('');
    setAlertMessage('Price alert saved. It will be checked while this page is open.');
  }

  async function enableNotifications() {
    if (typeof Notification === 'undefined') { setAlertMessage('This browser does not support desktop notifications. In-page alerts will still work.'); return; }
    try {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === 'granted');
      setAlertMessage(permission === 'granted' ? 'Browser notifications enabled.' : 'Notifications were not enabled. In-page alerts will still work.');
    } catch { setAlertMessage('Could not enable browser notifications. In-page alerts will still work.'); }
  }

  useEffect(() => {
    if (!priceAlerts.some(alert => !alert.triggeredAt)) return undefined;
    let active = true;
    let inFlight = false;
    const checkAlerts = async () => {
      if (!active || inFlight || document.visibilityState === 'hidden') return;
      const pending = priceAlerts.filter(alert => !alert.triggeredAt);
      if (!pending.length) return;
      inFlight = true;
      try {
        const providerSymbols = [...new Set(pending.map(alert => BIQUOTE_SYMBOLS[alert.symbol] || alert.symbol.replace(/[^A-Z0-9]/g, '')))];
        const params = new URLSearchParams();
        providerSymbols.forEach(item => params.append('symbols', item));
        const response = await fetch('https://biquote.io/api/latest?' + params.toString(), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || payload.error || 'Price feed unavailable');
        const triggered = [];
        for (const alert of pending) {
          const providerSymbol = BIQUOTE_SYMBOLS[alert.symbol] || alert.symbol.replace(/[^A-Z0-9]/g, '');
          const tick = Array.isArray(payload) ? payload.find(item => String(item?.symbol).toUpperCase() === providerSymbol)
            : payload?.[providerSymbol] || payload?.items?.find(item => String(item?.symbol).toUpperCase() === providerSymbol);
          const bid = Number(tick?.bid), ask = Number(tick?.ask), mid = Number(tick?.mid);
          const price = tick?.mid != null && Number.isFinite(mid) ? mid
            : tick?.bid != null && tick?.ask != null && Number.isFinite(bid) && Number.isFinite(ask) ? (bid + ask) / 2 : NaN;
          const quoteTime = tick?.timestamp || tick?.lastQuoteAt || tick?.time;
          const quoteAge = Number.isFinite(Number(tick?.quoteAgeSeconds)) ? Number(tick.quoteAgeSeconds)
            : quoteTime && Number.isFinite(Date.parse(quoteTime)) ? (Date.now() - Date.parse(quoteTime)) / 1000 : null;
          const quoteClosed = String(tick?.marketState || '').toLowerCase() === 'closed';
          const quoteStale = Boolean(tick?.stale) || (quoteAge != null && quoteAge > 300);
          if (!Number.isFinite(price) || price <= 0 || quoteClosed || quoteStale) continue;
          const reached = alert.direction === 'above' ? price >= Number(alert.target) : price <= Number(alert.target);
          if (reached) triggered.push({ ...alert, triggeredAt: new Date().toISOString(), triggeredPrice: price });
        }
        if (active && triggered.length) {
          setPriceAlerts(current => {
            const next = current.map(item => triggered.find(hit => hit.id === item.id) || item);
            try { localStorage.setItem(ALERTS_KEY, JSON.stringify(next)); } catch { /* Keep in-memory alert state. */ }
            return next;
          });
          for (const alert of triggered) {
            if (notifiedIds.current.has(alert.id)) continue;
            notifiedIds.current.add(alert.id);
            const message = `${alert.symbol} reached ${alert.direction} ${alert.target}. Latest indicative price: ${Number(alert.triggeredPrice).toLocaleString()}.`;
            setAlertMessage(message);
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try { new Notification('NEXUSEL price alert', { body: message }); } catch { /* In-page alert remains available. */ }
            }
          }
        }
      } catch {
        if (active) setAlertMessage('Price check unavailable right now. Alerts will retry automatically.');
      } finally { inFlight = false; }
    };
    checkAlerts();
    const timer = setInterval(checkAlerts, 30000);
    const onVisibility = () => { if (document.visibilityState === 'visible') checkAlerts(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisibility); };
  }, [priceAlerts]);

  function saveWatchlist(next) {
    setWatchlist(next);
    try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next)); } catch { /* Browser storage may be unavailable. */ }
  }

  function addToWatchlist() {
    const candidate = watchlistChoice || symbol;
    if (!ALL_SYMBOLS.includes(candidate) || watchlist.includes(candidate) || watchlist.length >= 20) return;
    saveWatchlist([...watchlist, candidate]);
    setWatchlistChoice('');
  }

  function selectWatchlistSymbol(item) {
    const matchingGroup = Object.keys(MARKET_GROUPS).find(name => MARKET_GROUPS[name].includes(item));
    if (matchingGroup) { setGroup(matchingGroup); setSymbol(item); }
  }

  function chooseGroup(next) {
    setGroup(next);
    setSymbol(MARKET_GROUPS[next][0]);
  }

  return <section className="panel market-workspace market-workspace-focus">
    <div className="market-focus-heading">
      <div><span className="eyebrow">NEXUS TERMINAL</span><h2>Market charts</h2></div>
      <span className="market-focus-feed"><i /> TradingView</span>
    </div>
    <div className="market-focus-controls">
      <div className="market-tabs" role="tablist" aria-label="Market category">
        {Object.keys(MARKET_GROUPS).map(name => <button key={name} type="button" className={group === name ? 'selected' : ''} onClick={() => chooseGroup(name)}>{name}</button>)}
      </div>
      <label className="market-focus-instrument">Market
        <select value={symbol} onChange={e => setSymbol(e.target.value)}>
          {symbols.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <div className="market-focus-timeframes" role="group" aria-label="Chart timeframe">
        {[['1','1m'],['5','5m'],['15','15m'],['30','30m'],['60','1H'],['240','4H'],['D','1D'],['W','1W']].map(([value,label]) =>
          <button key={value} type="button" className={timeframe === value ? 'selected' : ''} onClick={() => setTimeframe(value)}>{label}</button>
        )}
      </div>
    </div>
    {tradingViewSymbol ? <MarketChart symbol={tradingViewSymbol} interval={timeframe} label={symbol + ' candlestick chart'} /> : <div className="chart-shell chart-empty"><b>Chart mapping unavailable</b><span>TradingView does not currently have a configured chart symbol for {symbol} in this workspace.</span></div>}
    <div className="chart-expand-row"><span className="market-data-status"><b>NEXUSEL AI DATA:</b> {dataStatus === 'checking' ? 'Checking market feed…' : dataStatus === 'connected' ? `Connected · ${candleInfo?.count || 0} hourly candles` : 'Market feed temporarily unavailable'}</span><button type="button" className="chart-expand-button" onClick={() => setChartExpanded(true)} aria-label="Expand TradingView chart" title="Expand chart">⛶ Full screen</button></div>
    {chartExpanded && <div className="chart-fullscreen" role="dialog" aria-modal="true" aria-label={symbol + ' full-screen TradingView chart'}>
      <div className="chart-fullscreen-toolbar"><button type="button" className="chart-back-button" onClick={() => setChartExpanded(false)}>← Back to terminal</button><strong>{symbol} · {timeframe === 'D' ? 'Daily' : timeframe === 'W' ? 'Weekly' : timeframe === '60' ? '1 hour' : timeframe === '240' ? '4 hours' : timeframe + ' minutes'}</strong></div>
      {tradingViewSymbol ? <MarketChart symbol={tradingViewSymbol} interval={timeframe} label={symbol + ' full-screen candlestick chart'} /> : <div className="chart-shell chart-empty">Chart mapping unavailable</div>}
    </div>}
  </section>;
}