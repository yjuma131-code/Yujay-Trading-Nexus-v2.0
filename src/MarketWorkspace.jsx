import { useMemo, useState } from 'react';
import { MARKET_GROUPS, PROVIDER_POLICY, getMarketSymbols } from './marketData.js';
import MarketChart from './MarketChart.jsx';

export default function MarketWorkspace() {
  const [group, setGroup] = useState('Forex');
  const [symbol, setSymbol] = useState('EUR/USD');
  const symbols = useMemo(() => getMarketSymbols(group), [group]);
  function chooseGroup(next) { setGroup(next); setSymbol(MARKET_GROUPS[next][0]); }
  return <section className="panel market-workspace">
    <span className="eyebrow">MULTI-ASSET MARKET TERMINAL</span>
    <h2>Market watch & charts</h2>
    <p className="muted">One workspace for Forex, crypto, gold, indices and stocks.</p>
    <div className="market-tabs" role="tablist" aria-label="Market category">
      {Object.keys(MARKET_GROUPS).map(name => <button key={name} type="button" className={group === name ? 'selected' : ''} onClick={() => chooseGroup(name)}>{name}</button>)}
    </div>
    <div className="market-toolbar">
      <label className="muted">Instrument&nbsp;
        <select value={symbol} onChange={e => setSymbol(e.target.value)}>
          {symbols.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <div className="feed-status"><span>●</span> DATA FEED NOT CONNECTED</div>
    </div>
    <MarketChart label={symbol + ' candlestick chart'} />
    <p className="market-footnote"><b>{symbol}</b> · {group}. Chart engine: TradingView Lightweight Charts (Apache 2.0). {PROVIDER_POLICY.charting.note} {PROVIDER_POLICY.feeds.note}</p>
  </section>;
}
