import { useEffect, useRef } from 'react';

// TradingView hosts this free, branded chart widget and supplies the displayed
// market data. It is separate from YUJAY's own data/API layer.
export default function MarketChart({ symbol = 'FX:EURUSD', label = 'Market chart' }) {
  const host = useRef(null);

  useEffect(() => {
    const root = host.current;
    if (!root) return;

    root.innerHTML = '';
    const widget = document.createElement('div');
    widget.className = 'tradingview-widget-container';
    widget.style.width = '100%';
    widget.style.height = '100%';

    const chart = document.createElement('div');
    chart.className = 'tradingview-widget-container__widget';
    chart.style.width = '100%';
    chart.style.height = 'calc(100% - 32px)';

    const credit = document.createElement('div');
    credit.className = 'tradingview-widget-copyright';
    credit.style.cssText = 'height:32px;display:flex;align-items:center;justify-content:center;font-size:11px;color:#91a1b5;';
    const link = document.createElement('a');
    link.href = 'https://www.tradingview.com/';
    link.target = '_blank';
    link.rel = 'noopener nofollow';
    link.textContent = 'Charts powered by TradingView';
    link.style.color = 'inherit';
    credit.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.text = JSON.stringify({
      autosize: true,
      symbol,
      interval: '60',
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'en',
      allow_symbol_change: true,
      hide_side_toolbar: false,
      hide_top_toolbar: false,
      hide_legend: false,
      hide_volume: false,
      withdateranges: true,
      details: false,
      calendar: false,
      support_host: 'https://www.tradingview.com'
    });

    widget.append(chart, credit, script);
    root.appendChild(widget);

    return () => {
      root.innerHTML = '';
    };
  }, [symbol]);

  return <div className="chart-shell" aria-label={label}>
    <div ref={host} style={{ width: '100%', height: '100%', minHeight: '420px' }} />
  </div>;
}
