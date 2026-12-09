import { useEffect, useRef } from 'react';
import { createChart, CandlestickSeries, ColorType } from 'lightweight-charts';

export default function MarketChart({ candles = [], label = 'Market chart' }) {
  const host = useRef(null);
  useEffect(() => {
    if (!host.current) return;
    const chart = createChart(host.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: '#09111e' }, textColor: '#91a1b5' },
      grid: { vertLines: { color: '#172538' }, horzLines: { color: '#172538' } },
      rightPriceScale: { borderColor: '#26364b' },
      timeScale: { borderColor: '#26364b', timeVisible: true },
      crosshair: { vertLine: { color: '#3c6c70' }, horzLine: { color: '#3c6c70' } },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#28c99e', downColor: '#f06b78',
      borderUpColor: '#28c99e', borderDownColor: '#f06b78',
      wickUpColor: '#28c99e', wickDownColor: '#f06b78',
    });
    if (candles.length) series.setData(candles);
    const observer = new ResizeObserver(() => chart.timeScale().fitContent());
    observer.observe(host.current);
    if (candles.length) chart.timeScale().fitContent();
    return () => { observer.disconnect(); chart.remove(); };
  }, [candles]);
  return <div className="chart-shell" aria-label={label}>
    <div ref={host} style={{ width: '100%', height: '100%' }} />
    {!candles.length && <div className="chart-empty"><b>Market feed not connected</b><span>We will display verified candles here when a provider<br/>with public-display permission is configured.</span></div>}
  </div>;
}
