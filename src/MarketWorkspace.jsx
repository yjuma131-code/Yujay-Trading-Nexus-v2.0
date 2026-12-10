import { useMemo, useState } from 'react';
import { MARKET_GROUPS, getMarketSymbols } from './marketData.js';
import MarketChart from './MarketChart.jsx';

const TRADINGVIEW_SYMBOLS = {
  Forex: {
    'EUR/USD': 'FX:EURUSD',
    'GBP/USD': 'FX:GBPUSD',
    'USD/JPY': 'FX:USDJPY',
    'AUD/USD': 'FX:AUDUSD',
    'USD/CHF': 'FX:USDCHF',
    'USD/CAD': 'FX:USDCAD',
  },
  Crypto: {
    'BTC/USDT': 'BINANCE:BTCUSDT',
    'ETH/USDT': 'BINANCE:ETHUSDT',
    'SOL/USDT': 'BINANCE:SOLUSDT',
  },
  Gold: { 'XAU/USD': 'OANDA:XAUUSD' },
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

export default function MarketWorkspace() {
  const [group, setGroup] = useState('Forex');
  const [symbol, setSymbol] = useState('EUR/USD');
  const symbols = useMemo(() => getMarketSymbols(group), [group]);
  const tradingViewSymbol = TRADINGVIEW_SYMBOLS[group]?.[symbol] || 'FX:EURUSD';

  function chooseGroup(next) {
    setGroup(next);
    setSymbol(MARKET_GROUPS[next][0]);
  }

  return <section className="panel market-workspace">
    <span className="eyebrow">MULTI-ASSET MARKET TERMINAL</span>
    <h2>Market watch & charts</h2>
    <p className="muted">Interactive charts powered by TradingView. Available symbols and data delays vary by market.</p>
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
    <MarketChart symbol={tradingViewSymbol} label={symbol + ' candlestick chart'} />
    <p className="market-footnote"><b>{symbol}</b> · {group}. Market chart and displayed data are provided by TradingView's free embeddable widget. Data availability and real-time status depend on the underlying exchange. This widget is for visual display; it does not provide a raw data API to YUJAY.</p>
  </section>;
}
