/**
 * YUJAY Nexus price-action context.
 * OHLC-derived proxies only: this is not exchange order-book or institutional-flow data.
 */
const mean = values => values.length ? values.reduce((a,b)=>a+b,0)/values.length : 0;

function pivots(candles, left=2, right=2) {
  const highs=[], lows=[];
  for (let i=left; i<candles.length-right; i+=1) {
    const bar=candles[i], before=candles.slice(i-left,i), after=candles.slice(i+1,i+right+1);
    if (before.every(x=>bar.high>x.high) && after.every(x=>bar.high>=x.high)) highs.push({index:i,price:bar.high});
    if (before.every(x=>bar.low<x.low) && after.every(x=>bar.low<=x.low)) lows.push({index:i,price:bar.low});
  }
  return {highs,lows};
}

export function analysePriceAction(candles, atrValue, emaFast, emaSlow) {
  const swings=pivots(candles);
  const last=candles[candles.length-1];
  const prior=candles.slice(-21,-1);
  const recentHigh=swings.highs.slice(-2), recentLow=swings.lows.slice(-2);
  const higherHighs=recentHigh.length===2 && recentHigh[1].price>recentHigh[0].price;
  const lowerHighs=recentHigh.length===2 && recentHigh[1].price<recentHigh[0].price;
  const higherLows=recentLow.length===2 && recentLow[1].price>recentLow[0].price;
  const lowerLows=recentLow.length===2 && recentLow[1].price<recentLow[0].price;
  const structure=higherHighs&&higherLows?'bullish':lowerHighs&&lowerLows?'bearish':'mixed';
  const swingLow=recentLow.at(-1)?.price ?? Math.min(...prior.map(x=>x.low));
  const swingHigh=recentHigh.at(-1)?.price ?? Math.max(...prior.map(x=>x.high));
  const liquiditySweepLow=last.low<swingLow && last.close>swingLow;
  const liquiditySweepHigh=last.high>swingHigh && last.close<swingHigh;

  let bullishFvg=null, bearishFvg=null;
  for(let i=Math.max(2,candles.length-12);i<candles.length;i+=1){
    const a=candles[i-2], c=candles[i];
    if(c.low>a.high) bullishFvg={low:a.high,high:c.low,index:i};
    if(c.high<a.low) bearishFvg={low:c.high,high:a.low,index:i};
  }
  const bullishFvgContext=!!bullishFvg && last.close>=bullishFvg.low-atrValue*0.15 && last.close<=bullishFvg.high+atrValue*0.5;
  const bearishFvgContext=!!bearishFvg && last.close<=bearishFvg.high+atrValue*0.15 && last.close>=bearishFvg.low-atrValue*0.5;
  const range= Math.max(...candles.slice(-12).map(x=>x.high))-Math.min(...candles.slice(-12).map(x=>x.low));
  const compressed=atrValue>0 && Math.abs(emaFast-emaSlow)/atrValue<0.12 && range/atrValue<4.5;
  const regime=compressed?'range_or_compression':Math.abs(emaFast-emaSlow)/atrValue>0.45?'directional':'transitioning';

  return {
    structure, regime,
    swingHigh: Number(swingHigh.toPrecision(8)),
    swingLow: Number(swingLow.toPrecision(8)),
    liquiditySweepLow, liquiditySweepHigh,
    bullishFvg: bullishFvg && {low:Number(bullishFvg.low.toPrecision(8)),high:Number(bullishFvg.high.toPrecision(8))},
    bearishFvg: bearishFvg && {low:Number(bearishFvg.low.toPrecision(8)),high:Number(bearishFvg.high.toPrecision(8))},
    bullishFvgContext, bearishFvgContext,
    bullishStructure:structure==='bullish',
    bearishStructure:structure==='bearish',
    compressed
  };
}
