import { useEffect, useMemo, useState } from 'react';
import { MARKET_GROUPS, getMarketSymbols } from './marketData.js';
import MarketChart from './MarketChart.jsx';
import { Star, Plus, X } from 'lucide-react';

const BIQUOTE_SYMBOLS = { 'BTC/USDT':'BTCUSD', 'ETH/USDT':'ETHUSD', 'SOL/USDT':'SOLUSD' };
const candleCache = new Map();
const CANDLE_CACHE_TTL = 30_000;
const WATCHLIST_KEY = 'yujay-nexus-watchlist-v1';
const ALL_SYMBOLS = Object.values(MARKET_GROUPS).flat();
const DEFAULT_WATCHLIST = ['EUR/USD', 'GBP/USD', 'XAU/USD', 'BTC/USDT'];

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

export default function MarketWorkspace({ selectedSymbol }) {
  const [group, setGroup] = useState('Forex');
  const [symbol, setSymbol] = useState('EUR/USD');
  const [dataStatus, setDataStatus] = useState('checking');
  const [candleInfo, setCandleInfo] = useState(null);
  const [chartExpanded, setChartExpanded] = useState(false);
  const [watchlist, setWatchlist] = useState(readWatchlist);
  const [watchlistChoice, setWatchlistChoice] = useState('');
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

  return <section className="panel market-workspace">
    <span className="eyebrow">MULTI-ASSET MARKET TERMINAL</span>
    <h2>Market watch & charts</h2>
    <p className="muted">Interactive charts powered by TradingView. YUJAY retrieves separate market candles for AI analysis.</p>
    <div className="market-tabs" role="tablist" aria-label="Market category">
      {Object.keys(MARKET_GROUPS).map(name => <button key={name} type="button" className={group === name ? 'selected' : ''} onClick={() => chooseGroup(name)}>{name}</button>)}
    </div>
    <div className="market-toolbar">
      <label className="muted">Instrument&nbsp;
        <select value={symbol} onChange={e => setSymbol(e.target.value)}>
          {symbols.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <div className="feed-status"><span>●</span> TRADINGVIEW CHART</div>
    </div>
    {!chartExpanded && (tradingViewSymbol ? <MarketChart symbol={tradingViewSymbol} label={symbol + ' candlestick chart'} /> : <div className="chart-shell chart-empty"><b>Chart mapping unavailable</b><span>TradingView does not currently have a configured chart symbol for {symbol} in this workspace.</span></div>)}
    <div className="chart-expand-row"><button type="button" className="chart-expand-button" onClick={() => setChartExpanded(true)} aria-label="Expand TradingView chart" title="Expand chart">⛶ Full screen</button></div>
    <div className="nexus-watchlist">
      <div className="nexus-watchlist-heading"><div><span className="eyebrow">YOUR MARKETS</span><h3><Star size={16} /> My watchlist</h3></div><span>{watchlist.length}/20 saved on this device</span></div>
      <div className="nexus-watchlist-items">
        {watchlist.map(item => <div className={'nexus-watchlist-item' + (item === symbol ? ' active' : '')} key={item}>
          <button type="button" className="nexus-watchlist-symbol" onClick={() => selectWatchlistSymbol(item)}>{item}</button>
          <button type="button" className="nexus-watchlist-remove" aria-label={'Remove ' + item + ' from watchlist'} onClick={() => saveWatchlist(watchlist.filter(value => value !== item))}><X size={14} /></button>
        </div>)}
        {!watchlist.length && <span className="muted">Your watchlist is empty. Add a market below.</span>}
      </div>
      <div className="nexus-watchlist-add"><select aria-label="Choose market to add" value={watchlistChoice} onChange={e => setWatchlistChoice(e.target.value)}><option value="">Choose a market…</option>{Object.entries(MARKET_GROUPS).map(([name, items]) => <optgroup key={name} label={name}>{items.filter(item => !watchlist.includes(item)).map(item => <option key={item} value={item}>{item}</option>)}</optgroup>)}</select><button type="button" onClick={addToWatchlist} disabled={watchlist.length >= 20 || (!watchlistChoice && watchlist.includes(symbol))}><Plus size={15} /> Add market</button></div>
      <small className="market-footnote">Your watchlist is stored in this browser only. It does not sync between devices yet.</small>
    </div>
    <div className="market-data-status" aria-live="polite">
      <b>YUJAY AI MARKET DATA:</b>{' '}
      {dataStatus === 'checking' && 'Checking BiQuote connection…'}
      {dataStatus === 'connected' && `Connected · ${candleInfo.count} hourly candles available`}
      {dataStatus === 'unavailable' && 'No candle data returned for this instrument right now.'}
      {dataStatus === 'connected' && candleInfo.latest && <span> · Latest candle close: {candleInfo.latest.close}</span>}
    </div>
    <p className="market-footnote"><b>{symbol}</b> · {group}. TradingView supplies the visible chart. BiQuote supplies indicative OHLC data to YUJAY AI; the browser retrieves display data directly from the provider. Prices may differ from your broker and should be checked before trading.</p>
    {chartExpanded && <div className="chart-fullscreen" role="dialog" aria-modal="true" aria-label={symbol + ' full-screen TradingView chart'}>
      <div className="chart-fullscreen-toolbar"><button type="button" className="chart-back-button" onClick={() => setChartExpanded(false)}>← Back</button></div>
      {tradingViewSymbol ? <MarketChart symbol={tradingViewSymbol} label={symbol + ' full-screen candlestick chart'} /> : <div className="chart-shell chart-empty">Chart mapping unavailable</div>}
    </div>}
  </section>;
}
