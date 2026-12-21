// Pattern definitions stay separate from the shared player. Prices are fictional.
// Each entry is authored bullish; the player mirrors it for its bearish twin.
export const CHART_PATTERN_DATA = [
{n:['Double bottom','Double top'],w:[[0,90],[8,40],[15,65],[22,40],[29,62],[33,76],[38,66],[49,96]],marks:[8,22],lines:[[10,65,48,65]],brk:31,rt:38,en:40,stop:61,tgt:90},
{n:['Triple bottom','Triple top'],w:[[0,90],[6,42],[10,64],[15,42],[20,64],[25,42],[30,62],[34,76],[39,66],[49,96]],marks:[6,15,25],lines:[[8,65,48,65]],brk:32,rt:39,en:41,stop:61,tgt:88},
{n:['Inverse head and shoulders','Head and shoulders'],w:[[0,88],[6,48],[11,65],[17,35],[23,65],[28,48],[31,62],[34,76],[39,66],[49,96]],marks:[6,17,28],lines:[[10,65,48,65]],brk:32,rt:39,en:41,stop:61,tgt:95},
{n:['Ascending triangle','Descending triangle'],w:[[0,40],[7,65],[12,45],[18,65],[23,53],[28,65],[31,60],[34,76],[39,66],[49,90]],marks:[12,23,31],lines:[[7,65,48,65],[12,45,33,63]],brk:33,rt:39,en:41,stop:61,tgt:85},
{n:['Bull flag','Bear flag'],w:[[0,30],[12,70],[16,60],[19,66],[23,56],[26,62],[29,53],[33,69],[38,56],[49,95]],marks:[16,23],lines:[[12,70,40,54],[16,60,29,52.6]],brk:31,rt:38,en:40,stop:52,tgt:95},
{n:['Falling wedge','Rising wedge'],w:[[0,95],[6,55],[11,75],[17,45],[22,62],[27,40],[30,48],[34,66],[39,43],[49,80]],marks:[17,27],lines:[[11,75,40,41],[6,55,30,38]],brk:31,rt:39,en:41,stop:39,tgt:80},
{n:['Bullish rectangle','Bearish rectangle'],w:[[0,35],[7,65],[11,50],[16,65],[21,50],[26,65],[29,50],[34,76],[39,66],[49,90]],marks:[11,21,29],lines:[[7,65,48,65],[11,50,30,50]],brk:32,rt:39,en:41,stop:61,tgt:80},
{n:['Cup and handle','Inverted cup and handle'],w:[[0,50],[5,65],[10,48],[15,40],[20,48],[25,65],[29,57],[34,76],[39,66],[49,95]],marks:[15,29],lines:[[5,65,48,65]],brk:32,rt:39,en:41,stop:61,tgt:90},
{n:['Symmetrical triangle (bullish)','Symmetrical triangle (bearish)'],w:[[0,42],[6,76],[11,49],[16,70],[21,53],[26,66],[30,58],[34,76],[39,66],[49,92]],marks:[6,11,16,21,26],lines:[[6,76,34,62],[6,42,34,62]],brk:33,rt:39,en:41,stop:60,tgt:88},
{n:['Bull pennant','Bear pennant'],w:[[0,28],[9,76],[14,58],[18,68],[22,60],[26,65],[30,61],[34,78],[39,68],[49,96]],marks:[14,22,30],lines:[[14,68,34,64],[14,58,34,64]],brk:32,rt:39,en:41,stop:60,tgt:92},
{n:['Bullish channel','Bearish channel'],w:[[0,36],[6,64],[11,44],[16,72],[21,52],[26,80],[31,60],[36,88],[41,68],[49,96]],marks:[6,16,26,36],lines:[[0,48,48,82],[0,28,48,62]],brk:42,rt:46,en:47,stop:61,tgt:95},
{n:['Bullish pullback to trendline','Bearish pullback to trendline'],w:[[0,34],[8,58],[14,46],[21,72],[27,59],[33,84],[38,70],[42,88],[46,80],[49,96]],marks:[8,21,33,38],lines:[[0,38,48,82]],brk:42,rt:46,en:47,stop:68,tgt:96},
{n:['Bullish range breakout','Bearish range breakdown'],w:[[0,50],[6,70],[11,48],[16,70],[21,49],[26,69],[31,50],[35,78],[40,69],[49,96]],marks:[6,11,16,21,26,31],lines:[[6,70,48,70],[6,48,31,48]],brk:34,rt:40,en:42,stop:67,tgt:92},
{n:['Bullish failed-breakout recovery','Bearish failed-breakout reversal'],w:[[0,48],[7,70],[13,50],[19,70],[25,49],[31,72],[35,78],[39,66],[43,82],[49,94]],marks:[7,13,19,25,31,35],lines:[[7,70,48,70],[7,48,31,48]],brk:34,rt:39,en:41,stop:65,tgt:90}
];
export const patternNames = CHART_PATTERN_DATA.flatMap(p=>p.n);
