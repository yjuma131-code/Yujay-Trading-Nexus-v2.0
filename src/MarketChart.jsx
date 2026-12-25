import { useEffect, useRef } from 'react';

// TradingView currently provides the visible chart; NEXUSEL retains its own
// independent market-data layer for AI analysis.
export default function MarketChart({ symbol = 'FX:EURUSD', interval = '60', label = 'Market chart' }) {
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
    chart.style.height = '100%';

    let preferences = {};
    try { preferences = JSON.parse(localStorage.getItem('yujay-nexus-preferences-v1') || '{}'); } catch { /* Use chart defaults. */ }
    const validColour = value => /^#[0-9a-fA-F]{6}$/.test(value || '');
    const bullish = validColour(preferences.bullishColor) ? preferences.bullishColor : '#26a69a';
    const bearish = validColour(preferences.bearishColor) ? preferences.bearishColor : '#ef5350';
    const bullishBorder = validColour(preferences.bullishBorderColor) ? preferences.bullishBorderColor : bullish;
    const bearishBorder = validColour(preferences.bearishBorderColor) ? preferences.bearishBorderColor : bearish;
    const bullishWick = validColour(preferences.bullishWickColor) ? preferences.bullishWickColor : bullish;
    const bearishWick = validColour(preferences.bearishWickColor) ? preferences.bearishWickColor : bearish;
    const background = validColour(preferences.chartBackground) ? preferences.chartBackground : '#0b111c';
    const overrides = {
      'paneProperties.background': background,
      'paneProperties.backgroundType': 'solid',
      'paneProperties.vertGridProperties.visible': preferences.chartGridVisible !== false,
      'paneProperties.horzGridProperties.visible': preferences.chartGridVisible !== false,
      'mainSeriesProperties.style': preferences.chartStyle === 'line' ? 2 : 1,
      'mainSeriesProperties.candleStyle.upColor': bullish,
      'mainSeriesProperties.candleStyle.downColor': bearish,
      'mainSeriesProperties.candleStyle.borderUpColor': bullishBorder,
      'mainSeriesProperties.candleStyle.borderDownColor': bearishBorder,
      'mainSeriesProperties.candleStyle.wickUpColor': bullishWick,
      'mainSeriesProperties.candleStyle.wickDownColor': bearishWick,
      'paneProperties.vertGridProperties.style': preferences.chartGridStyle === 'solid' ? 0 : 1,
      'paneProperties.horzGridProperties.style': preferences.chartGridStyle === 'solid' ? 0 : 1
    };
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.text = JSON.stringify({
      autosize: true,
      symbol,
      interval,
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: preferences.chartStyle === 'line' ? '2' : '1',
      overrides,
      locale: 'en',
      allow_symbol_change: true,
      hide_side_toolbar: preferences.chartShowSideToolbar === false,
      studies: [],
      hide_top_toolbar: preferences.chartShowTopToolbar === false,
      hide_legend: preferences.chartShowLegend === false,
      hide_volume: preferences.chartShowVolume === false,
      withdateranges: true,
      details: false,
      calendar: false,
      support_host: 'https://www.tradingview.com'
    });

    widget.append(chart, script);
    root.appendChild(widget);

    return () => { root.innerHTML = ''; };
  }, [symbol, interval]);

  return <div className="chart-shell chart-shell-large" aria-label={label}>
    <div ref={host} style={{ width: '100%', height: '100%', minHeight: 0 }} />
  </div>;
}
