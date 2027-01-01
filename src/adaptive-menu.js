// Menu styles (open, slim, dock) and colour themes. Remove the import in main.jsx to undo.
import './adaptive-menu.css'
const KEY='yujay-nexus-preferences-v1', root=document.documentElement
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch{return {}}}
const themes=[['Blue','#3F6FE8','#145A8D'],['Green','#178F68','#0F6B57'],['Violet','#7C5CD6','#4F46A5'],['Orange','#C2611F','#9A4A1A'],['Graphite','#5D6B85','#3E4A60']]
let menu='open'
try{menu=localStorage.getItem('nx-menu')||'open'}catch{}
root.dataset.nxMenu=menu

const btn=document.createElement('button'), panel=document.createElement('div')
btn.type='button';btn.className='nx-look-btn';btn.textContent='◐';btn.setAttribute('aria-label','Appearance');btn.setAttribute('aria-expanded','false')
panel.className='nx-look';panel.hidden=true
const b=(attr,label,on,style='')=>`<button type="button" ${attr} aria-pressed="${on}" style="${style}">${label}</button>`
function render(){const p=read(KEY),light=p.themeMode==='light'
panel.innerHTML='<strong>Colour</strong><div>'+themes.map((t,i)=>b(`data-theme-i="${i}" aria-label="${t[0]}" title="${t[0]}" class="sw"`,'',(p.accentColor||'').toUpperCase()===t[1],`background:${t[1]}`)).join('')+'</div><strong>Mode</strong><div>'+b('data-mode="dark"','Dark',!light)+b('data-mode="light"','Light',light)+'</div><strong>Menu</strong><div>'+[['open','Open'],['slim','Slim'],['dock','Dock']].map(([k,n])=>b(`data-menu="${k}"`,n,menu===k)).join('')+'</div>'}
const open=v=>{panel.hidden=!v;btn.setAttribute('aria-expanded',v);if(v)render()}
btn.onclick=()=>open(panel.hidden)
panel.onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset
if(d.menu){menu=d.menu;root.dataset.nxMenu=menu;try{localStorage.setItem('nx-menu',menu)}catch{};render();return}
const p=read(KEY)
if(d.themeI){const [,a,a2]=themes[+d.themeI];Object.assign(p,{accentColor:a,accentColor2:a2,accentCount:2,autoShiftColors:false})}
if(d.mode)p.themeMode=d.mode
try{localStorage.setItem(KEY,JSON.stringify(p));location.reload()}catch{}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)})
document.body.append(btn,panel)
