// Демо-офис проката: живая карта острова, роли, путь клиента.
// Процессы повторяют работающий прокат: заявка → «Беру» → бронь → договор
// → выдача → аренда → возврат → акт → залог; сервис, касса, серверная,
// маркетинг. Это пример: люди, номера и суммы придуманы.
{
const $=(s)=>document.querySelector(s);
const esc=(t)=>String(t).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=(n)=>n.toLocaleString('ru-RU').replace(/ /g,' ');
const wait=(ms)=>new Promise((r)=>setTimeout(r,reduce?Math.min(ms,250):ms));
const {autoplay,openBot}=window.MG;
const R=(a,b)=>a+Math.random()*(b-a);
const pick=(a)=>a[Math.floor(Math.random()*a.length)];
const NS='http://www.w3.org/2000/svg';

/* ============ проекция и примитивы ============ */
const P=(x,y,z=0)=>[(x-y)*32,(x+y)*16-z];
const f1=(n)=>n.toFixed(1);
const pts=(a)=>a.map((p)=>f1(p[0])+','+f1(p[1])).join(' ');
const poly=(a,f,e='')=>`<polygon points="${pts(a)}" fill="${f}" ${e}/>`;
const quad=(x0,y0,x1,y1,f,z=0,e='')=>poly([P(x0,y0,z),P(x1,y0,z),P(x1,y1,z),P(x0,y1,z)],f,e);
const box=(x0,y0,x1,y1,h,t,l,r,z=0)=>poly([P(x0,y1,z),P(x1,y1,z),P(x1,y1,z+h),P(x0,y1,z+h)],l)+poly([P(x1,y0,z),P(x1,y1,z),P(x1,y1,z+h),P(x1,y0,z+h)],r)+poly([P(x0,y0,z+h),P(x1,y0,z+h),P(x1,y1,z+h),P(x0,y1,z+h)],t);
const ln=(a,b,c,w=2,e='')=>`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" ${e}/>`;
const shade=(h,k)=>{const n=parseInt(h.slice(1),16);return `rgb(${Math.round((n>>16)*k)},${Math.round((n>>8&255)*k)},${Math.round((n&255)*k)})`;};
const at=(x,y,z,s)=>{const [X,Y]=P(x,y,z);return `<g transform="translate(${f1(X)} ${f1(Y)})">${s}</g>`;};
/* текст на стене вдоль оси x */
const wallText=(x,y,z,txt,size,fill,cls='',extra='')=>{const [X,Y]=P(x,y,z);return `<text class="${cls}" transform="matrix(.894 .447 0 1 ${f1(X)} ${f1(Y)})" font-size="${size}" fill="${fill}" ${extra}>${txt}</text>`;};
const VB={x:-1300,y:-110,w:2860,h:1470};
const objs=[];
const add=(k,s)=>objs.push([k,s]);
let seed=11;
const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const ST={free:'#3BC46B',rent:'#FF8A3D',book:'#4E8BF0',repair:'#F2B544'};

/* ============ спрайты ============ */
const U=(a,b)=>[a*.894,a*.447-b];
function scootSVG(col){
  const p=(l)=>pts(l.map((q)=>U(q[0],q[1])));
  return `<ellipse cx="0" cy="1" rx="13" ry="5" fill="rgba(0,0,0,.22)"/>`+
   `<ellipse cx="${f1(U(-8,0)[0])}" cy="${f1(U(-8,0)[1])}" rx="4" ry="3.2" fill="#1C1C22"/><ellipse cx="${f1(U(8,0)[0])}" cy="${f1(U(8,0)[1])}" rx="4" ry="3.2" fill="#1C1C22"/>`+
   `<polygon points="${p([[-11,3],[7,3],[7,6],[-11,9]])}" fill="${col}"/><polygon points="${p([[-11,6],[-2,6],[-2,11],[-11,11]])}" fill="${col}"/>`+
   `<polygon points="${p([[-10,11],[-3,11],[-3,13],[-10,13]])}" fill="#222"/><polygon points="${p([[6,3],[9,3],[10,17],[7,17]])}" fill="${col}"/>`+
   `<line x1="${f1(U(6,17)[0])}" y1="${f1(U(6,17)[1])}" x2="${f1(U(12,17)[0])}" y2="${f1(U(12,17)[1])}" stroke="#222" stroke-width="2.2" stroke-linecap="round"/>`;
}
const barSVG=(st,y)=>st?`<rect x="-7" y="${y}" width="14" height="3.6" rx="1.8" fill="${ST[st]}" stroke="rgba(0,0,0,.4)" stroke-width=".6"/>`:'';
const bikeSVG=(col,ax,st)=>(ax==='y'?`<g transform="scale(-1 1)">${scootSVG(col)}</g>`:scootSVG(col))+barSVG(st,-27);
function carSVG(col,ax,st){
  const [a,b]=ax==='x'?[.72,.36]:[.36,.72];
  let s=`<ellipse cx="0" cy="3" rx="30" ry="12" fill="rgba(0,0,0,.2)"/>`;
  s+=box(-a,-b,a,b,10,col,shade(col,.86),shade(col,.68),3);
  const [c,d]=ax==='x'?[.38,.3]:[.3,.38];
  s+=box(-c,-d,c,d,8,'#2B3444','#A9D6EA','#86B8CF',13);
  const wh=(p)=>`<ellipse cx="${f1(p[0])}" cy="${f1(p[1]-1)}" rx="4.4" ry="3.4" fill="#1C1C22"/>`;
  s+=ax==='x'?wh(P(-a*.6,b,3))+wh(P(a*.6,b,3)):wh(P(a,-b*.6,3))+wh(P(a,b*.6,3));
  return s+barSVG(st,-35);
}
function charSVG(c){
  const acc={
    tie:'<path d="M0 -30L-2.2 -24L0 -16L2.2 -24Z" fill="#17171B"/>',
    bow:'<path d="M6 -44l5 -3v6zM6 -44l-1 -5 6 2z" fill="#FF2E93"/><path d="M6 -40Q12 -34 9 -26" stroke="'+c.hair+'" stroke-width="4" fill="none" stroke-linecap="round"/>',
    cap:'<path d="M-7.5 -40Q0 -51 7.5 -40Z" fill="#C23A24"/><rect x="2" y="-41.5" width="9" height="3" rx="1.5" fill="#C23A24"/>',
    glasses:'<circle cx="-2.7" cy="-37" r="2.4" fill="none" stroke="#222" stroke-width="1.3"/><circle cx="2.7" cy="-37" r="2.4" fill="none" stroke="#222" stroke-width="1.3"/>',
    long:'<path d="M-7 -40Q-9 -30 -6 -24M7 -40Q9 -30 6 -24" stroke="'+c.hair+'" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-2.5" cy="-36" r="1" fill="#C0182F"/>',
    head:'<path d="M-7.5 -38Q0 -50 7.5 -38" stroke="#1C1C22" stroke-width="1.8" fill="none"/><rect x="5.6" y="-39" width="3" height="5" rx="1" fill="#1C1C22"/>',
    mega:'<path d="M7 -27l10 -6v12z" fill="#FF7A1A" stroke="#7A2E0C" stroke-width=".8"/><rect x="4" y="-27.5" width="4" height="4" fill="#333"/><path d="M-7 -40Q-9 -31 -5 -27" stroke="'+c.hair+'" stroke-width="4" fill="none" stroke-linecap="round"/>',
    phone:'<rect x="6" y="-27" width="4" height="7" rx="1" fill="#1C1C22"/>',
    none:''
  }[c.acc||'none'];
  return `<ellipse cx="0" cy="0" rx="9" ry="4" fill="rgba(0,0,0,.28)"/>`+
   `<rect x="-5" y="-14" width="4" height="14" rx="1.6" fill="${c.pants}"/><rect x="1" y="-14" width="4" height="14" rx="1.6" fill="${c.pants}"/>`+
   `<rect x="-7.5" y="-31" width="15" height="19" rx="6" fill="${c.shirt}" stroke="rgba(0,0,0,.25)"/>`+
   `<circle cx="0" cy="-37" r="7" fill="${c.skin}"/><path d="M-7.2 -38Q-7 -46.5 0 -46.5Q7 -46.5 7.2 -38Q4 -42.5 0 -42.5Q-4 -42.5 -7.2 -38Z" fill="${c.hair}"/>`+acc;
}
const robotSVG=()=>`<ellipse cx="0" cy="0" rx="9" ry="4" fill="rgba(0,0,0,.25)"/><rect x="-7" y="-26" width="14" height="22" rx="5" fill="#E9EEF5" stroke="#8C98AB"/><rect x="-4" y="-5" width="3" height="5" fill="#8C98AB"/><rect x="1" y="-5" width="3" height="5" fill="#8C98AB"/><rect x="-8" y="-41" width="16" height="14" rx="4" fill="#E9EEF5" stroke="#8C98AB"/><rect x="-5.5" y="-38.5" width="11" height="8" rx="2" fill="#1C2433"/><circle cx="-2.5" cy="-34.5" r="1.5" fill="#5FE0F0"/><circle cx="2.5" cy="-34.5" r="1.5" fill="#5FE0F0"/><line x1="0" y1="-41" x2="0" y2="-46" stroke="#8C98AB" stroke-width="1.5"/><circle cx="0" cy="-47" r="2.2" fill="#FF7A1A"/>`;

/* ============ мир ============ */
const ROOF=['#E0533D','#4E7FD0','#8E5BD0','#F08A3C','#2FA59A','#D04F7A','#3D8A5A','#C9A227','#5A6BD8'];
const CARC=['#E85D75','#8B5E3C','#9AA3AF','#F4F2EC','#C23A24','#2FA59A','#2F6FB0','#F08A3C','#D9C7A1','#1C1C22'];
const BIKEC=['#C23A24','#2F6FB0','#F4F2EC','#1C1C22','#F2C230','#2FA59A','#E85D75','#7A8796'];
function house(x,y,w,d,roof,h=26){
  const ap=P(x+w/2,y+d/2,h+22);
  add(x+y+w+d-.3,box(x,y,x+w,y+d,h,'#FBF7EF','#F1E9DA','#DCD1BC')+
    poly([P(x,y,h),P(x,y+d,h),ap],shade(roof,.7))+poly([P(x,y,h),P(x+w,y,h),ap],shade(roof,.78))+
    poly([P(x,y+d,h),P(x+w,y+d,h),ap],roof)+poly([P(x+w,y,h),P(x+w,y+d,h),ap],shade(roof,.85))+
    poly([P(x+w*.42,y+d,0),P(x+w*.6,y+d,0),P(x+w*.6,y+d,15),P(x+w*.42,y+d,15)],'#8B6B4B')+
    poly([P(x+w*.12,y+d,9),P(x+w*.3,y+d,9),P(x+w*.3,y+d,19),P(x+w*.12,y+d,19)],'#BFE3F2','class="win"')+
    poly([P(x+w,y+d*.2,9),P(x+w,y+d*.45,9),P(x+w,y+d*.45,19),P(x+w,y+d*.2,19)],'#BFE3F2','class="win"')+
    poly([P(x+w,y+d*.58,9),P(x+w,y+d*.82,9),P(x+w,y+d*.82,19),P(x+w,y+d*.58,19)],'#BFE3F2','class="win"'));
}
function palm(x,y,s=1){
  const [X,Y]=P(x,y),h=52*s;
  let o=`<ellipse cx="${f1(X+8)}" cy="${f1(Y+2)}" rx="${f1(16*s)}" ry="${f1(6*s)}" fill="rgba(0,40,20,.18)"/><path d="M${f1(X)} ${f1(Y)}Q${f1(X-6*s)} ${f1(Y-h/2)} ${f1(X+3*s)} ${f1(Y-h)}" stroke="#9A7552" stroke-width="${f1(6*s)}" fill="none" stroke-linecap="round"/>`;
  for(let i=0;i<7;i++){const a=i*51+rnd()*20;o+=`<ellipse cx="${f1(X+3*s)}" cy="${f1(Y-h)}" rx="${f1(22*s)}" ry="${f1(6*s)}" fill="${i%2?'#2E9A55':'#26874A'}" transform="rotate(${a.toFixed(0)} ${f1(X+3*s)} ${f1(Y-h)}) translate(${f1(16*s)} 0)"/>`;}
  add(x+y+.3,o);
}
function bush(x,y,r=1){const [X,Y]=P(x,y);add(x+y+.1,`<ellipse cx="${f1(X)}" cy="${f1(Y-6*r)}" rx="${f1(14*r)}" ry="${f1(9*r)}" fill="#3E9B4F"/><ellipse cx="${f1(X-5*r)}" cy="${f1(Y-9*r)}" rx="${f1(8*r)}" ry="${f1(6*r)}" fill="#4DB062"/>`);}
function lamp(x,y){const [X,Y]=P(x,y);add(x+y+.2,`<line x1="${f1(X)}" y1="${f1(Y)}" x2="${f1(X)}" y2="${f1(Y-48)}" stroke="#3B3F48" stroke-width="2.4"/><path d="M${f1(X)} ${f1(Y-48)}q7 -4 13 1" stroke="#3B3F48" stroke-width="2.4" fill="none"/><ellipse class="lampl" cx="${f1(X+13)}" cy="${f1(Y-46)}" rx="4.4" ry="2.4" fill="#FFE9A8"/>`);}
function umbrella(x,y,c){const [X,Y]=P(x,y);add(x+y+.2,box(x+.25,y-.25,x+1.25,y+.2,3,'#fff','#E6E0D2','#D3CBB8')+`<ellipse cx="${f1(X)}" cy="${f1(Y+1)}" rx="16" ry="6" fill="rgba(0,0,0,.12)"/><line x1="${f1(X)}" y1="${f1(Y)}" x2="${f1(X)}" y2="${f1(Y-30)}" stroke="#7A6A55" stroke-width="2"/><path d="M${f1(X-21)} ${f1(Y-26)}Q${f1(X)} ${f1(Y-45)} ${f1(X+21)} ${f1(Y-26)}Z" fill="${c}"/><path d="M${f1(X-21)} ${f1(Y-26)}Q${f1(X-7)} ${f1(Y-31)} ${f1(X)} ${f1(Y-26)}Q${f1(X+7)} ${f1(Y-31)} ${f1(X+21)} ${f1(Y-26)}" fill="#fff" opacity=".45"/>`);}
const desk=(x0,y0,x1,y1,mon=true)=>add(x1+y1,box(x0,y0,x1,y1,13,'#FFFFFF','#E3DED3','#CFC8BA')+(mon?box(x0+(x1-x0)*.3,y0+.05,x0+(x1-x0)*.7,y0+.18,12,'#2A2D3A','#2A2D3A','#1F222C',13):''));
const plant=(x,y)=>{const [X,Y]=P(x,y,14);add(x+y+.3,box(x-.18,y-.18,x+.18,y+.18,12,'#C07A4C','#C07A4C','#A4653C')+`<ellipse cx="${f1(X)}" cy="${f1(Y-6)}" rx="12" ry="9" fill="#2E9A55"/><ellipse cx="${f1(X-4)}" cy="${f1(Y-11)}" rx="6" ry="5" fill="#3DB168"/>`);};
const glass=(x0,y0,x1,y1,h)=>box(x0,y0,x1,y1,h,'rgba(220,242,252,.55)','rgba(175,222,242,.32)','rgba(150,205,230,.32)');
/* стоянки */
const STALLS=Array.from({length:11},(_,i)=>[18.25+i*.62,22.85]);

function buildWorld(){
  let g='';
  /* море, пляж, трава */
  g+=quad(-16,-16,60,52,'#1B5B8E')+quad(-3.4,-3.4,47.4,39.4,'#2479B0')+quad(-2.2,-2.2,46.2,38.2,'#3594C8');
  g+=quad(-1.2,-1.2,45.2,37.2,'#EBD6A2')+quad(2.6,0.4,44.2,36.2,'#E4CB92');
  g+=quad(3.0,0.6,43.6,35.6,'#7CC46B');
  for(let i=0;i<120;i++){const x=3.4+rnd()*40,y=1+rnd()*34;const [X,Y]=P(x,y);g+=`<ellipse cx="${f1(X)}" cy="${f1(Y)}" rx="${f1(6+rnd()*12)}" ry="${f1(3+rnd()*5)}" fill="${rnd()<.5?'#6CB55D':'#88CD76'}" opacity=".7"/>`;}
  for(let i=0;i<14;i++){const [X,Y]=P(-2.6-rnd()*8,2+rnd()*34);g+=`<path class="wave" style="animation-delay:-${(rnd()*4).toFixed(1)}s" d="M${f1(X-18)} ${f1(Y)}q9 -5 18 0t18 0" stroke="#BFE6F7" stroke-width="2" fill="none"/>`;}
  for(let i=0;i<10;i++){const [X,Y]=P(2+rnd()*40,-2.4-rnd()*6);g+=`<path class="wave" style="animation-delay:-${(rnd()*4).toFixed(1)}s" d="M${f1(X-18)} ${f1(Y)}q9 -5 18 0t18 0" stroke="#BFE6F7" stroke-width="2" fill="none"/>`;}
  /* дороги */
  const road=(x0,y0,x1,y1)=>{g+=quad(x0,y0,x1,y1,'#41464F')+quad(x0,y0,x1,y1,'none',0,'stroke="#9AA0A8" stroke-width="1.5"');};
  road(2.6,7.0,43.6,8.4);road(2.6,27.6,43.6,29.0);road(2.6,7.0,4.0,35.6);road(38.0,0.6,39.4,35.6);road(26.0,8.4,27.4,27.6);
  const dash=(a,b)=>{g+=ln(P(...a),P(...b),'#E8E4D8',2.4,'stroke-dasharray="14 12"');};
  dash([4,7.7],[26,7.7]);dash([27.4,7.7],[38,7.7]);dash([39.4,7.7],[43.6,7.7]);
  dash([4,28.3],[26,28.3]);dash([27.4,28.3],[38,28.3]);dash([39.4,28.3],[43.6,28.3]);
  dash([3.3,8.4],[3.3,27.6]);dash([3.3,29],[3.3,35.6]);dash([38.7,0.6],[38.7,7]);dash([38.7,8.4],[38.7,27.6]);dash([38.7,29],[38.7,35.6]);dash([26.7,8.4],[26.7,27.6]);
  for(let i=0;i<6;i++)g+=quad(20.1+i*.3,28.95,20.25+i*.3,29.5,'#E8E4D8');
  /* кампус: дорожки, офис, сервис, парковки */
  g+=quad(8.6,15.5,25.6,16.8,'#E7E1D3')+quad(15.9,16.8,16.8,26.2,'#DDD6C6');
  for(let x=9.4;x<25.6;x+=.8)g+=ln(P(x,15.5),P(x,16.8),'#D6CFBF',1);
  g+=quad(8.6,9.4,18.8,15.5,'#D9B07A');
  for(let x=9.2;x<18.8;x+=.6)g+=ln(P(x,9.4),P(x,15.5),'#C99B63',1);
  g+=quad(18.8,9.4,22,12.2,'#CBD5E1')+quad(18.8,12.2,22,15.5,'#3FA7A0');
  for(let x=19.4;x<22;x+=.8)g+=ln(P(x,12.2),P(x,15.5),'#3A9891',1);
  g+=quad(8.6,15.42,22,15.58,'#9C7A4E')+quad(21.92,9.4,22.08,15.5,'#9C7A4E');
  g+=quad(4.6,17,10,23,'#D5D8DE');
  g+=ln(P(5.9,17.3),P(5.9,22.8),'#F2C230',2)+ln(P(8.3,17.3),P(8.3,22.8),'#F2C230',2);
  const [oX,oY]=P(7.4,21.5);g+=`<ellipse cx="${f1(oX)}" cy="${f1(oY)}" rx="22" ry="8" fill="#A9AEB8" opacity=".6"/>`;
  g+=quad(10.8,17.0,15.8,18.6,'#C9C2B2');
  for(let i=0;i<8;i++)g+=ln(P(10.9+i*.68,17.1),P(10.9+i*.68,18.5),'#F4F1EA',1.2);
  g+=quad(10.3,20.0,12.9,22.8,'#CFC6B4');
  g+=quad(16.8,17.0,25.6,27.4,'#4A4F5B');
  for(let i=0;i<=7;i++)g+=ln(P(17.8+i,17.1),P(17.8+i,18.8),'#E8E4D8',1.4);
  for(let r=0;r<3;r++)for(let i=0;i<=11;i++){const x=17.95+i*.62,y=19.35+r*1.4;g+=ln(P(x,y),P(x,y+1.0),'#C9C6BD',1.1);}
  const [pX,pY]=P(24.2,26.4);g+=`<text transform="matrix(.894 .447 -.894 .447 ${f1(pX)} ${f1(pY)})" font-size="30" font-weight="800" fill="#E8E4D8" font-family="Manrope,sans-serif">P</text>`;
  g+=quad(29.4,18.0,32.4,20.8,'#B9B4A6');
  g+=quad(0.4,17.2,2.4,19.2,'#D8C08A');
  /* офис: задние стены, окна, вывеска */
  add(1,box(8.6,9.22,22,9.4,50,'#F4EFE6','#F4EFE6','#DDD5C6'));
  add(1.05,[9.2,10.8,12.4,14.0,15.6,17.2].map((a)=>poly([P(a,9.4,16),P(a+1.1,9.4,16),P(a+1.1,9.4,38),P(a,9.4,38)],'#BFE3F2','class="win"')).join(''));
  add(1,box(8.42,9.4,8.6,15.5,50,'#F4EFE6','#DDD5C6','#EDE6D8'));
  add(1.05,[10.0,12.4].map((b)=>poly([P(8.6,b,16),P(8.6,b+1.4,16),P(8.6,b+1.4,38),P(8.6,b,38)],'#BFE3F2','class="win"')).join(''));
  add(1.2,`<g id="sign" class="sign" data-sign>`+
    wallText(10.4,9.3,54,'MARKET GAME',38,'#7A2E0C','sign__a','font-family="Unbounded,Manrope,sans-serif" font-weight="700" dy="3"')+
    wallText(10.4,9.3,54,'MARKET GAME',38,'#FF7A1A','sign__a','font-family="Unbounded,Manrope,sans-serif" font-weight="700"')+
    wallText(10.4,9.3,54,'ВАША ВЫВЕСКА',33,'#0E3B5C','sign__b','font-family="Unbounded,Manrope,sans-serif" font-weight="700" dy="3"')+
    wallText(10.4,9.3,54,'ВАША ВЫВЕСКА',33,'#33C2FF','sign__b','font-family="Unbounded,Manrope,sans-serif" font-weight="700"')+`</g>`);
  /* шоурум: подиумы с техникой, диван, растения */
  [[9.7,10.5,'#F4F2EC'],[11.1,10.5,'#C23A24'],[12.5,10.5,'#2F6FB0']].forEach(([x,y,c])=>{const [X,Y]=P(x,y);add(x+y+.5,`<ellipse cx="${f1(X)}" cy="${f1(Y)}" rx="26" ry="12" fill="#ECE7DE" stroke="#C9C2B4"/>`+at(x,y,3,bikeSVG(c,'x')));});
  add(8.95+14.4,box(8.7,12.2,8.98,14.4,20,'#2FA59A','#278E85','#1F756D')+box(8.98,12.2,9.5,14.4,9,'#36B5A9','#2FA59A','#278E85'));
  plant(9.0,11.6);plant(13.3,9.8);plant(18.3,15.1);
  /* столы: менеджер, стол клиента, владелец */
  desk(14.2,10.0,15.6,10.6);desk(15.9,10.0,17.3,10.6);desk(15.2,12.8,16.8,13.4);
  add(28.5,box(16.3,11.1,16.6,11.4,8,'#4A4F5E','#3A3F4C','#2D313C'));
  /* серверная */
  add(19.9+10.15,box(20.2,9.5,20.9,10.1,56,'#3A3F52','#2A2E3D','#20232F')+box(21.0,9.5,21.7,10.1,56,'#3A3F52','#2A2E3D','#20232F'));
  {let leds='';for(let r=0;r<6;r++)for(let c=0;c<4;c++)for(const x0 of [20.25,21.05]){const [X,Y]=P(x0+.1+c*.13,10.1,10+r*7.4);leds+=`<rect class="led" style="animation-delay:-${(rnd()*2).toFixed(2)}s" x="${f1(X)}" y="${f1(Y)}" width="3" height="2" fill="${(r+c)%3?'#5FE08F':'#5AB8FF'}"/>`;}
   add(31.95,`<g id="leds">${leds}</g>`);}
  desk(19.2,10.2,20.4,10.7);
  add(18.98+12.2,glass(18.8,9.4,18.98,10.6,44)+glass(18.8,11.5,18.98,12.2,44));
  add(22+12.2+.05,glass(18.8,12.12,22,12.2,44));
  /* финансы: стол, два сейфа (касса и залоги) */
  desk(19.4,12.9,20.6,13.5);
  const safe=(y0)=>{const [X,Y]=P(21.85,y0+.27,11);return box(21.25,y0,21.85,y0+.55,22,'#4A4F5E','#3A3F4C','#2D313C')+`<circle cx="${f1(X)}" cy="${f1(Y)}" r="3" fill="#C9A227"/>`;};
  add(34.9,safe(12.45)+safe(13.15));
  add(18.98+14.2,glass(18.8,12.2,18.98,14.1,30)+glass(18.8,15.0,18.98,15.5,30));
  /* вход: стеклянная дверь, табло «сейчас на сайте», робот */
  add(15.5+12.5,`<g id="gdoor"></g>`);
  add(15.6+13.2,box(13.1,15.62,13.2,15.72,30,'#3B3F48','#3B3F48','#2A2D35')+`<g>`+poly([P(12.85,15.7,30),P(13.75,15.7,30),P(13.75,15.7,46),P(12.85,15.7,46)],'#1C2130')+wallText(12.92,15.7,34,'на сайте: <tspan id="onsite">7</tspan>',8.5,'#6FE0A6','','font-weight="800" font-family="Manrope,sans-serif"')+`</g>`);
  /* сервис: стены, вывеска, подъёмник, стеллаж, шины */
  add(2,box(4.6,16.82,10,17,42,'#E3E5EA','#E3E5EA','#C7CAD1'));
  add(2,box(4.42,17,4.6,23,42,'#E3E5EA','#C7CAD1','#B8BCC4'));
  add(2.1,poly([P(5.6,17,26),P(8.6,17,26),P(8.6,17,38),P(5.6,17,38)],'#C23A24')+wallText(5.95,17,28.5,'СЕРВИС',12,'#fff','','font-weight="800" font-family="Unbounded,Manrope,sans-serif"'));
  add(6.4+17.7,box(6.15,17.45,6.4,17.7,40,'#F2C230','#D9A91C','#BF9515')+box(7.85,17.45,8.1,17.7,40,'#F2C230','#D9A91C','#BF9515'));
  add(8.1+19.1,box(6.1,17.7,8.1,19.1,3,'#8A8F99','#6E737C','#5C6169',14));
  add(5.1+22.4,box(4.7,19.4,5.1,22.4,34,'#8A90A0','#6F7583','#5C6170')+[20,21,22].map((y)=>[10,22].map((z)=>{const [X,Y]=P(5.1,y,z);return `<ellipse cx="${f1(X)}" cy="${f1(Y)}" rx="6" ry="5" fill="#222"/>`;}).join('')).join(''));
  {const [X,Y]=P(8.9,22.2);add(31.2,[0,6,12].map((z)=>`<ellipse cx="${f1(X)}" cy="${f1(Y-z)}" rx="12" ry="5.5" fill="#26262C" stroke="#4A4A52"/>`).join(''));}
  add(5.6+17.6,box(5.0,17.2,5.6,17.6,14,'#C23A24','#A92F1C','#8E2616'));
  /* кофе и курилка у боковой двери сервиса */
  add(10.95+20.65,box(10.4,20.1,10.95,20.65,10,'#8B6B4B','#7A5C3F','#6A4F36')+box(10.45,20.15,10.9,20.55,17,'#2A2D3A','#3A3F52','#20232F',10)+(()=>{const [X,Y]=P(10.9,20.35,22);return `<circle cx="${f1(X-2)}" cy="${f1(Y)}" r="2.2" fill="#FF4D3A"/>`;})());
  add(12.5+22.2,box(11.0,21.9,12.5,22.2,7,'#8B6B4B','#7A5C3F','#6A4F36'));
  add(12.8+20.8,box(12.55,20.55,12.8,20.8,13,'#9AA0AA','#7E848E','#6B717B'));
  palm(13.0,23.0,.9);
  /* стоянка сотрудников */
  [BIKEC[1],BIKEC[6],BIKEC[3],BIKEC[4],BIKEC[2],BIKEC[5]].forEach((c,i)=>add(11.25+i*.68+17.8,at(11.25+i*.68,17.8,0,bikeSVG(c,'y'))));
  /* парковка проката: машины и скутеры со статусами */
  for(let i=0;i<7;i++){const x=18.3+i,st=i===2?'book':i===5?'rent':'free';if(st==='rent')continue;add(x+17.9+.6,at(x,17.9,0,carSVG(CARC[(i*3)%CARC.length],'y',st)));}
  for(let r=0;r<2;r++)for(let i=0;i<11;i++){const x=18.25+i*.62,y=20.05+r*1.4;const k=(i*7+r*3)%10;if(k===4)continue;const st=k===1?'book':'free';add(x+y+.5,at(x,y,0,bikeSVG(BIKEC[(i+r*3)%BIKEC.length],'y',st)));}
  /* будка выдачи, ворота */
  add(24.0+26.4,box(23.0,25.4,24.0,26.4,30,'#F4EFE6','#E3DBCB','#CFC5B2')+box(22.9,25.3,24.1,26.5,4,'#C23A24','#A12E1B','#8E2616',30)+poly([P(23.2,26.4,14),P(23.8,26.4,14),P(23.8,26.4,26),P(23.2,26.4,26)],'#BFE3F2'));
  add(20.3+27.5,box(20.1,27.3,20.3,27.5,30,'#C23A24','#A92F1C','#8E2616'));
  add(21.9+27.5,box(21.7,27.3,21.9,27.5,30,'#C23A24','#A92F1C','#8E2616')+ln(P(21.8,27.4,26),P(20.2,27.4,26),'#F4F2EC',3,'stroke-linecap="round"'));
  /* внешняя парковка «у знакомого» */
  [0,1,2].forEach((i)=>add(29.9+i*.8+19.4+.4,at(29.9+i*.8,19.4,0,bikeSVG(BIKEC[(i+2)%BIKEC.length],'y','free'))));
  /* дома */
  let k=0;
  for(const x of [5.2,8.8,12.4,16.0,19.6,23.2,29.6,33.0,41.2])house(x,2.2,2.2,2.2,ROOF[k++%ROOF.length]);
  for(const x of [29.6,32.6,35.4])for(const y of [10.6,14.4,22.2,25.0])if(!(x===29.6&&y===22.2))house(x,y,2.1,2.1,ROOF[k++%ROOF.length]);
  house(32.6,18.0,2.1,2.1,ROOF[k++%ROOF.length]);house(35.4,18.0,2.1,2.1,ROOF[k++%ROOF.length]);
  for(const y of [10.6,15.4,20.2,25.0])house(41.6,y,1.9,1.9,ROOF[k++%ROOF.length]);
  for(const x of [6.2,9.8,13.4,17.0,20.6,24.2,29.6,33.2])house(x,31.2,2.2,2.2,ROOF[k++%ROOF.length]);
  house(41.6,31.2,1.9,1.9,ROOF[k++%ROOF.length]);
  /* зелень, фонари, пляж */
  [[5.2,10],[6.8,12.6],[5.4,14.6],[7.6,9.4],[6.0,24.6],[8.6,25.8],[11.6,25.4],[14.8,26.6],[4.8,26.4],[17.4,5.6],[27.8,9.2],[37.2,9.4],[37.4,16.6],[28.0,26.4],[40.6,4.6],[42.6,13],[42.8,23],[25.6,33.6],[37.2,33.8],[31.2,33.8],[15.2,34],[8.2,34],[0.8,9],[1.6,24],[1.2,30],[0.6,4]].forEach(([x,y],i)=>palm(x,y,i%3?1:.85));
  [[7.6,13.4],[6.4,9.0],[10.2,26.6],[13.6,24.8],[24.6,9.0],[30.6,27.0],[36.8,12.6],[36.8,21.0]].forEach(([x,y])=>bush(x,y,.9+rnd()*.4));
  for(let x=6;x<43;x+=5.2)lamp(x,6.6);
  for(let x=6;x<43;x+=5.2)lamp(x,29.4);
  for(let y=10;y<35;y+=5)lamp(2.3,y);
  for(let y=10;y<27;y+=5)lamp(25.7,y);
  lamp(16.6,26.6);lamp(25.4,17.2);
  [[0.4,11,'#E0533D'],[0.9,13.6,'#F2C230'],[0.3,21,'#2FA59A'],[0.9,23.6,'#E85D75'],[0.5,27,'#4E7FD0'],[0.6,33,'#F08A3C']].forEach(([x,y,c])=>umbrella(x,y,c));
  objs.sort((a,b)=>a[0]-b[0]);
  $('#svg').innerHTML=`<g>${g}${objs.map((o)=>o[1]).join('')}</g>`;
  $('#svg').setAttribute('viewBox',`${VB.x} ${VB.y} ${VB.w} ${VB.h}`);
  const s2=document.createElementNS(NS,'svg');s2.id='svg2';s2.setAttribute('aria-hidden','true');s2.setAttribute('viewBox',`${VB.x} ${VB.y} ${VB.w} ${VB.h}`);
  s2.innerHTML='<g id="movers"></g><g id="chars"></g><g id="fx"></g>';
  $('#svg').after(s2);
}

/* ============ дверь и вывеска ============ */
let doorOpen=0,doorDraw=-1;
function drawDoor(){
  const o=doorOpen*.5;
  const pane=(x0,x1)=>poly([P(x0,15.5,0),P(x1,15.5,0),P(x1,15.5,34),P(x0,15.5,34)],'rgba(190,230,245,.55)','stroke="#7FA9BD" stroke-width="1"');
  $('#gdoor').innerHTML=pane(11.2-o,11.8-o)+pane(11.8+o,12.4+o)+box(11.05,15.42,11.15,15.58,38,'#3B3F48','#3B3F48','#2A2D35')+box(12.45,15.42,12.55,15.58,38,'#3B3F48','#3B3F48','#2A2D35')+poly([P(11.05,15.5,34),P(12.55,15.5,34),P(12.55,15.5,38),P(11.05,15.5,38)],'#3B3F48');
}

/* ============ дорожки людей ============ */
const NODES={
 in:[11.8,14.8],show:[11.0,12.0],sofa:[9.8,13.0],sofa2:[9.8,13.9],aisleW:[13.6,12.0],mila:[14.9,11.2],cdesk:[16.6,11.7],aisleE:[18.3,12.0],
 boss:[16.0,13.95],hall:[13.8,14.8],srvdoor:[18.4,11.05],srv:[19.8,11.25],rack:[20.9,10.6],findoor:[18.4,14.6],vera:[20.0,14.15],safe:[21.0,14.2],
 door:[11.8,16.2],walkW:[10.4,16.2],walkE:[16.35,16.2],staffP:[13.3,16.85],
 garage:[10.6,19.4],lift:[8.4,19.6],rackG:[5.5,20.8],tires:[8.4,22.3],toolbox:[5.7,18.2],
 coffee:[11.15,20.9],bench:[11.4,22.55],bench2:[12.15,22.55],smoke:[12.45,21.15],cpath:[13.4,19.4],
 side:[16.35,19.4],lotN:[17.4,19.4],lotL:[17.4,24.6],lotM:[21.0,24.6],gate:[21.0,26.95],liza:[19.4,27.05],booth:[23.5,26.85],
 lotR:[25.1,24.6],lotNE:[25.1,16.3],gateOut:[21.0,28.4],robotP:[13.0,16.6]
};
const EDGES='in-show show-sofa sofa-sofa2 show-aisleW in-hall hall-aisleW aisleW-mila mila-cdesk cdesk-aisleE aisleE-srvdoor srvdoor-srv srv-rack aisleE-findoor hall-boss boss-findoor hall-findoor findoor-vera vera-safe in-door door-walkW door-walkE door-staffP walkE-staffP door-robotP walkW-garage garage-lift lift-toolbox garage-rackG garage-tires garage-coffee coffee-smoke coffee-bench bench-bench2 garage-cpath cpath-side walkE-side side-lotN side-lotL lotN-lotL lotL-lotM lotM-gate gate-liza gate-booth gate-gateOut lotM-lotR lotR-booth lotR-lotNE lotNE-walkE';
function graph(nodes,edges){
  const adj={};Object.keys(nodes).forEach((k)=>adj[k]=[]);
  edges.split(' ').forEach((e)=>{const [a,b]=e.split('-');const d=Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);adj[a].push([b,d]);adj[b].push([a,d]);});
  const near=(p)=>{let best=null,bd=1e9;for(const k in nodes){const d=Math.hypot(nodes[k][0]-p[0],nodes[k][1]-p[1]);if(d<bd){bd=d;best=k;}}return best;};
  const route=(a,b)=>{
    const dist={[a]:0},prev={},q=new Set(Object.keys(nodes));
    while(q.size){let u=null,du=1e9;for(const k of q){const d=dist[k]??1e9;if(d<du){du=d;u=k;}}if(u===null||u===b)break;q.delete(u);
      for(const [v,w] of adj[u]){const nd=du+w;if(nd<(dist[v]??1e9)){dist[v]=nd;prev[v]=u;}}}
    const out=[b];while(out[0]!==a&&prev[out[0]])out.unshift(prev[out[0]]);return out[0]===a?out:[a,b];
  };
  return {adj,near,route};
}
const PG=graph(NODES,EDGES);
const pt=(t)=>Array.isArray(t)?t:NODES[t];

/* ============ дороги машин ============ */
const VN={A:[3.3,7.7],B:[26.7,7.7],C:[38.7,7.7],D:[3.3,28.3],E:[26.7,28.3],F:[38.7,28.3],G:[21,28.3],H:[3.3,18.2],beach:[1.4,18.2],
  K:[26.7,18.0],M:[38.7,18.0],exitE:[43.8,7.7],exitS:[43.8,28.3],N:[38.7,0.8],S:[3.3,35.4]};
const VE='A-B B-C C-exitE A-H H-D H-beach D-G G-E E-F F-exitS B-K K-E C-M M-F C-N D-S';
const VG=graph(VN,VE);
const CRUISE=['A','B','C','D','E','F','G','H','K','M','beach'];
const lane=(pts)=>{
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const [ax,ay]=pts[i],[bx,by]=pts[i+1],d=Math.hypot(bx-ax,by-ay)||1;
    const nx=(by-ay)/d*.32,ny=-(bx-ax)/d*.32;
    out.push([ax+nx,ay+ny],[bx+nx,by+ny]);
  }
  return out.filter((p,i)=>!i||Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>.05);
};
const roadPath=(from,to)=>lane(VG.route(from,to).map((n)=>VN[n]));
const lotIn=(sx)=>[[21,27.3],[21,24.6],[sx,24.6],[sx,22.85]];
const lotOut=(sx)=>[[sx,24.6],[21,24.6],[21,27.3],[21,28.3]];

/* ============ персонажи ============ */
const STYLE_NAME={pony:'Розовые пони',game:'Игровой',strict:'Строгий',goth:'Готика'};
const STAFF={
  boss:{name:'Алекс',dat:'Алексу',role:'владелец',style:'owner',home:'boss',shirt:'#C23A24',hair:'#3A2A22',skin:'#E2B48F',pants:'#20232D',acc:'tie'},
  mila:{name:'Мила',dat:'Миле',role:'менеджер',style:'pony',home:'mila',shirt:'#FF5FAE',hair:'#6B3A1F',skin:'#F1C7A8',pants:'#3B3B4F',acc:'bow'},
  tony:{name:'Тони',dat:'Тони',role:'механик',style:'game',home:'lift',shirt:'#2F6FB0',hair:'#1E1E1E',skin:'#C98E6B',pants:'#2A2A2A',acc:'cap'},
  vera:{name:'Вера',dat:'Вере',role:'финансист',style:'strict',home:'vera',shirt:'#E9E6DE',hair:'#B98A4E',skin:'#F3D2B8',pants:'#2B2B33',acc:'glasses'},
  den:{name:'Дэн',dat:'Дэну',role:'выдача и возврат',style:'goth',home:'booth',shirt:'#1A1A1F',hair:'#0B0B0E',skin:'#EADBCD',pants:'#121216',acc:'long'},
  max:{name:'Макс',role:'админ',style:'npc',home:'srv',shirt:'#3A3F52',hair:'#2B2018',skin:'#E0B590',pants:'#20232D',acc:'head',npc:true},
  liza:{name:'Лиза',role:'маркетолог',style:'npc',home:'liza',shirt:'#7A5BD0',hair:'#C9763A',skin:'#F1C7A8',pants:'#2B2B33',acc:'mega',npc:true},
  robot:{name:'ИИ-бот',role:'отвечает клиентам',style:'robot',home:[13.0,16.75],robot:true,npc:true},
  you:{name:'Вы',dat:'вам',role:'клиент',style:'you',home:'gateOut',shirt:'#F2C230',hair:'#2B2018',skin:'#E8BE98',pants:'#2F6FB0',acc:'phone',hidden:true}
};
const GUESTS=['g1','g2','g3','g4'];
GUESTS.forEach((id,i)=>{STAFF[id]={name:'',role:'',style:'you',home:'gateOut',guest:true,hidden:true,shirt:['#4E7FD0','#E85D75','#2FA59A','#F08A3C'][i],hair:['#2B2018','#C9763A','#1E1E1E','#6B3A1F'][i],skin:['#E8BE98','#F1C7A8','#C98E6B','#F3D2B8'][i],pants:['#2B2B33','#3B3B4F','#20232D','#2F6FB0'][i],acc:'phone'};});
const ORDER=Object.keys(STAFF);
const C={};
function makeChars(){
  $('#chars').innerHTML=ORDER.map((id)=>`<g class="chg" id="c-${id}" data-who="${id}">${STAFF[id].robot?robotSVG():charSVG(STAFF[id])}</g>`).join('');
  ORDER.forEach((id)=>{
    const s=STAFF[id],h=pt(s.home);
    C[id]={id,x:h[0],y:h[1],path:[],done:null,hidden:!!s.hidden,el:$('#c-'+id),lab:null,say:null,sayT:0,busy:false,rt:null,speed:2.3};
    if(!s.guest){const lab=document.createElement('div');lab.className='lab'+(s.npc?' lab--npc':'');lab.setAttribute('data-who',id);lab.innerHTML=`${s.name}<span>${s.role}</span>`;$('#labs').appendChild(lab);C[id].lab=lab;}
    const say=document.createElement('div');say.className='say';say.hidden=true;$('#labs').appendChild(say);C[id].say=say;
  });
}
const home=(id)=>pt(STAFF[id].home);

/* ============ техника, которая ездит ============ */
const V={};
function makeVehicle(id,kind,col,x,y,st,hidden=false){
  const el=document.createElementNS(NS,'g');el.id='v-'+id;$('#movers').appendChild(el);
  const v={id,kind,col,x,y,z:0,path:[],done:null,hidden,el,st,ax:'y',speed:kind==='car'?3.4:3.0,drawn:''};
  V[id]=v;drawV(v);return v;
}
function drawV(v){
  const key=v.ax+v.st+v.col;if(key===v.drawn)return;v.drawn=key;
  v.el.innerHTML=v.kind==='car'?carSVG(v.col,v.ax,v.st):bikeSVG(v.col,v.ax,v.st);
}
const setSt=(v,st)=>{v.st=st;drawV(v);};
const stallOf={};
function makeVehicles(){
  STALLS.forEach(([x,y],i)=>{if(i===2||i===7)return;const v=makeVehicle('b'+i,'bike',BIKEC[(i*3)%BIKEC.length],x,y,i===9?'book':'free');v.stall=i;stallOf[i]=v.id;});
  V.b4.col='#F4F2EC';V.b4.drawn='';drawV(V.b4);
  V.mine=V.b4;
  makeVehicle('back','bike','#7A5BD0',VN.exitS[0],VN.exitS[1],'rent',true);
  makeVehicle('lift','bike','#2FA59A',7.1,18.4,'repair');V.lift.z=17;V.lift.ax='x';V.lift.drawn='';drawV(V.lift);
  makeVehicle('agent','car','#2F6FB0',VN.exitS[0],VN.exitS[1],'',true);
  makeVehicle('cour','bike','#C23A24',24.6,26.2,'',false);V.cour.ax='x';V.cour.drawn='';drawV(V.cour);
  ['b','b','c','c','b','c'].forEach((k,i)=>{const n=pick(CRUISE.filter((x)=>x!=='beach'));const v=makeVehicle('r'+i,k==='c'?'car':'bike',k==='c'?CARC[(i*4+1)%CARC.length]:BIKEC[(i*5+1)%BIKEC.length],VN[n][0],VN[n][1],'rent');v.node=n;v.renter=true;});
}
function go(o,path,speed){
  return new Promise((res)=>{
    if(!path.length){res();return;}
    if(reduce){const l=path[path.length-1];o.x=l[0];o.y=l[1];o.path=[];res();return;}
    o.path=path.slice();if(speed)o.speed=speed;o.done=res;
  });
}
function walkTo(id,target){
  const c=C[id],t=pt(target);
  const a=PG.near([c.x,c.y]),b=Array.isArray(target)?PG.near(t):target;
  const path=PG.route(a,b).map((n)=>NODES[n]);
  if(Array.isArray(target))path.push(t);
  return go(c,path);
}
const drive=(v,path)=>go(v,path);
async function cruise(v){
  const tok={};v.tok=tok;
  while(v.tok===tok){
    const nb=VG.adj[v.node].map((e)=>e[0]).filter((n)=>CRUISE.includes(n)&&n!==v.prev);
    const next=pick(nb.length?nb:VG.adj[v.node].map((e)=>e[0]).filter((n)=>CRUISE.includes(n)));
    await drive(v,roadPath(v.node,next));
    if(v.tok!==tok)return;
    v.prev=v.node;v.node=next;
    if(next==='beach')await wait(R(2500,5000));
  }
}
const nearestRoad=(v)=>VG.near([v.x,v.y]);

/* ============ эффекты ============ */
const FX={
  puff:'<circle class="fx-puff" r="4" fill="#E3E6EA"/>',
  steam:'<path class="fx-steam" d="M0 0q-4 -6 0 -12t0 -12" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  spark:'<g class="fx-spark"><circle cx="0" cy="0" r="2.2" fill="#FFE066"/><circle cx="6" cy="-4" r="1.6" fill="#FFB020"/><circle cx="-5" cy="-6" r="1.4" fill="#FFF3B0"/><circle cx="3" cy="5" r="1.3" fill="#FF8A3D"/></g>',
  flash:'<circle class="fx-flash" r="18" fill="#fff"/>',
  ring:'<ellipse class="fx-ring" rx="12" ry="6" fill="none" stroke="#FF8A3D" stroke-width="2.4"/>',
  burst:'<g class="fx-flash"><circle r="10" fill="#FFE066"/><path d="M0 -18V18M-18 0H18M-12 -12L12 12M12 -12L-12 12" stroke="#FFE066" stroke-width="2.5"/></g>'
};
function fx(kind,x,y,z=0,ms=1400){
  if(reduce)return;
  const [X,Y]=P(x,y,z);const g=document.createElementNS(NS,'g');
  g.setAttribute('transform',`translate(${f1(X)} ${f1(Y)})`);g.innerHTML=FX[kind];$('#fx').appendChild(g);
  setTimeout(()=>g.remove(),ms);
}
const flies=[];
function fly(text,a,b,ms=1100){
  const el=document.createElement('div');el.className='fly';el.textContent=text;$('#labs').appendChild(el);
  const f={el,a,b,t0:performance.now(),ms:reduce?10:ms};flies.push(f);
  return wait(f.ms).then(()=>{el.remove();const i=flies.indexOf(f);if(i>=0)flies.splice(i,1);});
}
const cpos=(id,z=40)=>[C[id].x,C[id].y,z];
async function puffs(id,n,kind='puff',gap=1500){for(let i=0;i<n;i++){const c=C[id];fx(kind,c.x+.15,c.y-.15,kind==='puff'?44:30,1800);await wait(gap);}}
async function sparksAt(x,y,z,n){for(let i=0;i<n;i++){fx('spark',x+R(-.15,.15),y+R(-.15,.15),z,600);await wait(R(180,380));}}
async function rings(id,n){for(let i=0;i<n;i++){const c=C[id];if(c.path.length)return;fx('ring',c.x+.35,c.y-.2,28,1500);await wait(700);}}
function leds(){const g=$('#leds');g.classList.add('fast');setTimeout(()=>g.classList.remove('fast'),2600);}

/* ============ разговоры и отметки ============ */
const STYLE={};ORDER.forEach((id)=>STYLE[id]=STAFF[id].style);
const styleOf=(id)=>STYLE[id];
function say(id,text,ms=2200){
  const c=C[id];c.say.textContent=text;c.say.className='say say--'+styleOf(id);c.say.hidden=false;c.sayT=performance.now()+(reduce?Math.max(ms,1800):ms);
  return wait(ms);
}
const marks={};
function mark(key,text,x,y,z){
  if(!text){if(marks[key]){marks[key].remove();delete marks[key];}return;}
  if(!marks[key]){marks[key]=document.createElement('div');marks[key].className='mark';$('#labs').appendChild(marks[key]);}
  marks[key].textContent=text;marks[key].dataset.p=[x,y,z].join(',');
}

/* ============ кадр ============ */
let S0=1,lastOrder='';
const toPx=(X,Y)=>[(X-VB.x)*S0,(Y-VB.y)*S0];
let view='start';
function place(){
  const now=performance.now();
  const order=ORDER.slice().sort((a,b)=>(C[a].x+C[a].y)-(C[b].x+C[b].y));
  for(const id of order){
    const c=C[id],[X,Y]=P(c.x,c.y);
    const key=f1(X)+','+f1(Y)+c.hidden;
    if(key!==c.k){c.k=key;c.el.setAttribute('transform',`translate(${f1(X)} ${f1(Y)})`);c.el.style.display=c.hidden?'none':'';}
    const [px,py]=toPx(X,Y-52);
    if(c.lab){c.lab.style.transform=`translate(${f1(px)}px,${f1(py)}px) translate(-50%,-100%)`;c.lab.hidden=c.hidden;
      c.lab.classList.toggle('lab--me',view==='emp:'+id||(view==='owner'&&id==='boss')||(view==='client'&&id==='you'));}
    if(!c.say.hidden&&now>c.sayT)c.say.hidden=true;
    if(!c.say.hidden){c.say.style.transform=`translate(${f1(px)}px,${f1(py-(c.lab?28:4))}px) translate(-50%,-100%)`;if(c.hidden)c.say.hidden=true;}
  }
  const ok=order.join();if(ok!==lastOrder){lastOrder=ok;const g=$('#chars');order.forEach((id)=>g.appendChild(C[id].el));}
  for(const v of Object.values(V)){
    const [X,Y]=P(v.x,v.y,v.z);const key=f1(X)+','+f1(Y)+v.hidden;
    if(key!==v.k){v.k=key;v.el.setAttribute('transform',`translate(${f1(X)} ${f1(Y)})`);v.el.style.display=v.hidden?'none':'';}
  }
  for(const m of Object.values(marks)){const [x,y,z]=m.dataset.p.split(',').map(Number);const [X,Y]=P(x,y,z);const [px,py]=toPx(X,Y);m.style.transform=`translate(${f1(px)}px,${f1(py)}px) translate(-50%,-100%)`;}
  for(const f of flies){
    const t=Math.min(1,(now-f.t0)/f.ms),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    const x=f.a[0]+(f.b[0]-f.a[0])*e,y=f.a[1]+(f.b[1]-f.a[1])*e,z=f.a[2]+(f.b[2]-f.a[2])*e+Math.sin(Math.PI*t)*50;
    const [X,Y]=P(x,y,z);const [px,py]=toPx(X,Y);f.el.style.transform=`translate(${f1(px)}px,${f1(py)}px) translate(-50%,-50%)`;
  }
  for(const p of places){const [X,Y]=P(p[1],p[2],p[3]);const [px,py]=toPx(X,Y);p[4].style.transform=`translate(${f1(px)}px,${f1(py)}px) translate(-50%,-100%)`;}
}
function step(dt){
  for(const o of [...Object.values(C),...Object.values(V)]){
    if(!o.path.length)continue;
    const [tx,ty]=o.path[0];const dx=tx-o.x,dy=ty-o.y,d=Math.hypot(dx,dy),s=o.speed*dt;
    if(o.kind&&d>.02){const ax=Math.abs(dx)>=Math.abs(dy)?'x':'y';if(ax!==o.ax){o.ax=ax;drawV(o);}}
    if(d<=s){o.x=tx;o.y=ty;o.path.shift();if(!o.path.length&&o.done){const f=o.done;o.done=null;f();}}
    else{o.x+=dx/d*s;o.y+=dy/d*s;}
  }
  const near=Object.values(C).some((c)=>!c.hidden&&!STAFF[c.id].robot&&Math.hypot(c.x-11.8,c.y-15.5)<1.4);
  doorOpen=Math.max(0,Math.min(1,doorOpen+(near?dt*3:-dt*2)));
  const dd=Math.round(doorOpen*10);if(dd!==doorDraw){doorDraw=dd;drawDoor();}
}
const places=[['Шоурум',10.2,12.6,4],['Серверная',21.6,11.6,4],['Финансы',21.4,14.9,4],['Производство · сервис',7.3,17.0,62],['Кофе и курилка',12.0,22.9,2],['Стоянка сотрудников',13.3,18.7,2],['Парковка проката',21.2,19.6,4],['Выдача',23.5,25.4,46],['Внешняя парковка',30.9,18.2,4],['Пляж',1.3,15.6,4]];

/* ============ масштаб и перемещение ============ */
let Z=1;
function baseScale(W){return W<700?.5:Math.min(1,Math.max(.62,W/1250));}
function minScale(W,H){return Math.max(W/VB.w,H/VB.h);}
function setScale(s,keepCenter=true){
  const st=$('#stage'),W=st.clientWidth,H=st.clientHeight;
  const cx=(st.scrollLeft+W/2)/S0+VB.x,cy=(st.scrollTop+H/2)/S0+VB.y;
  S0=Math.max(minScale(W,H),Math.min(1.6,s));
  const w=$('#world');w.style.width=VB.w*S0+'px';w.style.height=VB.h*S0+'px';
  if(keepCenter){st.scrollLeft=(cx-VB.x)*S0-W/2;st.scrollTop=(cy-VB.y)*S0-H/2;}
  place();
}
function centerOn(x,y){const st=$('#stage'),[X,Y]=P(x,y);st.scrollLeft=(X-VB.x)*S0-st.clientWidth/2;st.scrollTop=(Y-VB.y)*S0-st.clientHeight/2;}
function fitStage(){
  const st=$('#stage'),W=st.clientWidth;
  setScale(baseScale(W)*Z,false);
  centerOn(W<700?14.5:16,W<700?15.5:17.6);
}

/* ============ состояние бизнеса ============ */
const G={min:10*60,cash:48200,newReq:1,work:4,free:30,fleet:48,dayClosed:false,lastReq:131,online:7,
  alerts:[{id:'a19',t:'Не вернули вовремя: Honda ADV № 19',s:'аренда закончилась вчера в 18:00 · поручить Дэну',to:'den'},{id:'a129',t:'Заявка № 129: 3 ч без ответа',s:'клиент ждёт звонка · поручить Миле',to:'mila'}],
  reqs:[{n:128,what:'Скутер на 3 дня',who:'Мила',st:'в работе'},{n:129,what:'Авто на 5 дней · ждёт звонка',who:'—',st:'новая'}],
  tasks:[],nextTask:41,xp:{tony:320,mila:0,vera:0,den:0},events:[],tonyOil:false,denRet:false,milaCall:0};
const clock=()=>String(Math.floor(G.min/60)%24).padStart(2,'0')+':'+String(G.min%60).padStart(2,'0');
function ev(text){G.events.push([clock(),text]);if(G.events.length>30)G.events.shift();drawFeed();}
function drawFeed(){$('#feed').innerHTML=G.events.slice(-4).map((e)=>`<li><b>${e[0]}</b>${esc(e[1])}</li>`).join('');}
function hud(){
  $('#hud').innerHTML=`<span><small>Демо-прокат</small><b id="clk">${clock()}</b></span><span><small>Касса сегодня</small><b class="${G.dayClosed?'ok':''}">${fmt(G.cash)} ฿${G.dayClosed?' ✓':''}</b></span><span><small>Заявки</small><b>${G.newReq} нов. · ${G.work} в работе</b></span><span><small>Техника в работе</small><b>${G.fleet-G.free} из ${G.fleet} · ${Math.round((G.fleet-G.free)/G.fleet*100)}%</b></span>`;
  $('#alerts').innerHTML=G.alerts.map((a)=>`<button class="al" type="button" data-alert="${a.id}">${a.t}<small>${a.s}</small></button>`).join('');
}

/* ============ задачи: одна задача, разные стили ============ */
const TASK={
  mila:{plain:'Перезвонить клиенту по заявке № 129',due:'12:00',xp:30,alert:'a129',txt:{
    pony:'Привет, Мила! ♥ Пожалуйста, перезвони клиенту по заявке № 129 — он ждёт. Успеешь до 12:00? Ты лучшая ★',
    game:'КВЕСТ: ЗВОНОК КЛИЕНТУ #129 · ТАЙМЕР 12:00 · +30 XP',
    strict:'Поручение № {n}. Перезвонить клиенту по заявке № 129. Срок: 12:00.',
    goth:'Тишина затянулась. Клиент сто двадцать девять ждёт твоего голоса до 12:00.'}},
  tony:{plain:'Проверить тормоза Honda Click № 7',due:'15:00',xp:50,txt:{
    pony:'Тони, привет! ♥ Пожалуйста, проверь тормоза у скутера № 7 до 15:00. Ты чудо ★',
    game:'КВЕСТ: ТОРМОЗА БАЙКА #7 · ТАЙМЕР 15:00 · +50 XP',
    strict:'Поручение № {n}. Проверить тормоза Honda Click № 7. Срок: 15:00.',
    goth:'Тормоза седьмого байка взывают к тебе. Ответь им до 15:00.'}},
  vera:{plain:'Сверить кассу за вчера',due:'13:00',xp:40,txt:{
    pony:'Верочка, привет! ♥ Пожалуйста, сверь кассу за вчера до 13:00. Обнимаю ★',
    game:'КВЕСТ: СВЕРКА КАССЫ · ТАЙМЕР 13:00 · +40 XP',
    strict:'Поручение № {n}. Сверить кассу за вчерашний день. Срок: 13:00.',
    goth:'Цифры минувшего дня шепчут. Сведи их воедино до 13:00.'}},
  den:{plain:'Забрать просроченный Honda ADV № 19',due:'21:00',xp:60,alert:'a19',txt:{
    pony:'Дэн, привет! ♥ Пожалуйста, забери скутер № 19 у клиента — он задержал возврат. До 21:00, ладно? ★',
    game:'КВЕСТ: ВЕРНУТЬ БАЙК #19 НА БАЗУ · ТАЙМЕР 21:00 · +60 XP',
    strict:'Поручение № {n}. Забрать просроченный Honda ADV № 19 у клиента. Срок: 21:00.',
    goth:'Скутер девятнадцать не вернулся. Ночь поручает тебе вернуть его до 21:00.'}}
};
const DONE={pony:'Готово! Ты супер ♥',game:'КВЕСТ ВЫПОЛНЕН',strict:'Исполнено.',goth:'Свершилось.'};
const NEWQ={pony:'Новая задачка ♥',game:'НОВЫЙ КВЕСТ!',strict:'Новое поручение',goth:'Тебе знак…'};
const txtFor=(t,st)=>TASK[t.to].txt[st].replace('{n}',t.n);
const activeTask=(id)=>G.tasks.find((t)=>t.to===id&&t.st!=='done');
let lastSent=null;
function claim(id){const c=C[id];c.rt=null;c.busy=true;}
function free(id){C[id].busy=false;}
function assign(to){
  if(activeTask(to))return;
  const t={n:G.nextTask++,to,st:'sent',at:clock()};
  G.tasks.push(t);lastSent=t;
  say('boss',`Задача № ${t.n} → ${STAFF[to].name}`,1800);
  ev(`Задача № ${t.n} отправлена: ${STAFF[to].name}`);
  setTimeout(()=>say(to,NEWQ[styleOf(to)],2200),500);
  render();
  const cmp=$('#cmp');if(cmp)cmp.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
  setTimeout(()=>{if(t.st==='sent'&&view!=='emp:'+to)take(t);},2800);
}
async function take(t){
  if(t.st!=='sent')return;
  t.st='work';render();
  const id=t.to;claim(id);
  if(id==='mila'){await walkTo('mila','mila');await say('mila','Звоню по заявке № 129…',2400);G.reqs[1].st='в работе';G.reqs[1].who='Мила';G.reqs[1].what='Авто на 5 дней';G.newReq=Math.max(0,G.newReq-1);G.work++;await say('mila','Договорились ✓',1500);}
  if(id==='vera'){await walkTo('vera','safe');await say('vera','Сверяю кассу…',2400);await say('vera','Сошлось ✓',1500);await walkTo('vera','vera');}
  if(id==='tony'){const s=STALLS[6];await walkTo('tony',[s[0]+.1,s[1]+1.2]);await say('tony','Проверяю тормоза…',2400);sparksAt(s[0],s[1],8,4);await say('tony','Тормоза ✓',1200);await walkTo('tony','lift');}
  if(id==='den'){
    await walkTo('den','gateOut');C.den.hidden=true;await wait(1800);
    const v=V.back;v.x=VN.exitS[0];v.y=VN.exitS[1];v.hidden=false;setSt(v,'rent');
    await drive(v,roadPath('exitS','G'));
    const s=STALLS[7];await drive(v,lotIn(s[0]));setSt(v,'free');stallOf[7]='back';
    C.den.x=s[0]+.4;C.den.y=s[1]+1.0;C.den.hidden=false;G.free++;
    await walkTo('den','booth');
  }
  free(id);
  t.st='done';t.end=clock();
  G.xp[id]=(G.xp[id]||0)+TASK[id].xp;
  if(TASK[id].alert)G.alerts=G.alerts.filter((a)=>a.id!==TASK[id].alert);
  say(id,DONE[styleOf(id)],1800);
  ev(`Задача № ${t.n} выполнена: ${STAFF[id].name}`);
  render();hud();
}

/* ============ путь клиента ============ */
const CL={chat:[['bot','Здравствуйте! Это Демо-прокат на острове. Чем помочь?']],opts:['Нужен скутер на завтра'],step:1,model:'',price:0,busy:false};
function cpush(who,t){CL.chat.push([who,t]);if(view==='client')render();}
async function cbot(t,opts){
  CL.busy=true;CL.chat.push(['typing','печатает…']);if(view==='client')render();
  await wait(650);
  CL.chat.pop();CL.chat.push(['bot',t]);CL.opts=opts||[];CL.busy=false;if(view==='client')render();
}
async function cAct(o){
  if(CL.busy)return;
  CL.opts=[];cpush('me',o);
  if(o==='Нужен скутер на завтра'){await cbot('Есть на завтра:\nHonda Click 125 — 250 ฿ в день\nYamaha NMAX — 350 ฿ в день\nНа сколько дней?',['Click на 3 дня','NMAX на 3 дня']);return;}
  if(o==='Click на 3 дня'||o==='NMAX на 3 дня'){CL.model=o.startsWith('Click')?'Honda Click 125':'Yamaha NMAX';CL.price=o.startsWith('Click')?750:1050;
    await cbot(`${CL.model} на 3 дня — ${fmt(CL.price)} ฿, залог 3 000 ฿. Бронирую на завтра, 9:00?`,['Да, бронируйте']);return;}
  if(o==='Да, бронируйте'){
    CL.step=2;G.reqs.push({n:130,what:`${CL.model} · 3 дня`,who:'—',st:'новая',mine:true});G.newReq++;hud();
    fly('✉️',[13.0,16.75,44],[14.9,11.2,56],900);
    mark('req','№ 130 · это вы',14.9,11.2,74);ev(`Заявка № 130 из чата: ${CL.model}`);
    setSt(V.mine,'book');
    await cbot('Заявка № 130 у менеджера. Подтвердим в течение часа.\nСмотрите в игру: ваша заявка уже над офисом.');
    say('mila','Новая заявка № 130!',2000);
    setTimeout(()=>{if(view!=='emp:mila')milaTake(130);},2600);
    return;
  }
  if(o==='Приехать за скутером'){
    CL.step=3;const y=C.you;y.hidden=false;y.x=NODES.gateOut[0];y.y=NODES.gateOut[1];claim('you');
    await walkTo('you','cdesk');
    say('mila','Паспорт, пожалуйста',1800);
    await cbot('Вы на месте! Сфотографируйте паспорт — договор заполнится сам.',['Отправить фото паспорта']);return;
  }
  if(o==='Отправить фото паспорта'){
    fx('flash',16.6,11.7,30,700);mark('doc','✍️ договор № 0413 ✓',16.0,11.4,70);
    ev('Фото паспорта → договор № 0413 заполнен');await say('mila','Договор проверила ✓',1500);mark('doc','');
    await cbot(`Договор № 0413 готов. Оплата ${fmt(CL.price)} ฿ и залог 3 000 ฿ — наличными или переводом?`,['Наличными','Переводом']);return;
  }
  if(o==='Наличными'||o==='Переводом'){
    G.cash+=CL.price;G.free--;G.work=Math.max(0,G.work-1);hud();ev(`Оплата ${fmt(CL.price)} ฿ · ${o==='Наличными'?'наличные':'перевод'}, залог — во второй сейф`);
    fly(o==='Наличными'?'💵':'🪙',[16.6,11.7,30],[21.55,12.7,30]);setTimeout(()=>fly('🔒',[16.6,11.7,30],[21.55,13.4,30]),500);
    const r=G.reqs.find((q)=>q.n===130);if(r){r.st='выдан';}
    mark('req','');
    await cbot('Спасибо! Ключи у вас. Хорошей дороги!');
    CL.step=4;
    const v=V.mine,s=STALLS[v.stall];
    const denFree=!C.den.busy&&!activeTask('den');
    if(denFree){claim('den');walkTo('den',[s[0]+.45,s[1]+1.25]);}
    await walkTo('you',[s[0]-.1,s[1]+1.0]);
    if(denFree){fly('🔑',cpos('den'),cpos('you'),700);fx('burst',s[0],s[1],20,700);await wait(700);walkTo('den','booth').then(()=>free('den'));}
    C.you.hidden=true;setSt(v,'rent');stallOf[v.stall]=null;
    await drive(v,lotOut(s[0]));
    await drive(v,roadPath('G','exitE'));
    v.hidden=true;free('you');
    ev('Клиент уехал на скутере');
    await cbot('Вот и весь путь клиента: пара сообщений и две минуты у стойки.\nА Мила всё это время работала в своём портале. Посмотрите её сторону — или узнайте, как сделать так же у вас.',['Посмотреть сторону Милы','Хочу так же у себя','Пройти ещё раз']);
    return;
  }
  if(o==='Посмотреть сторону Милы'){setView('emp:mila');return;}
  if(o==='Хочу так же у себя'){openBot('game');return;}
  if(o==='Пройти ещё раз'){
    const v=V.mine,s=STALLS[v.stall];v.path=[];v.x=s[0];v.y=s[1];v.hidden=false;v.ax='y';setSt(v,'free');stallOf[v.stall]=v.id;G.free++;G.reqs=G.reqs.filter((q)=>q.n!==130);
    CL.chat=[['bot','Здравствуйте! Это Демо-прокат на острове. Чем помочь?']];CL.opts=['Нужен скутер на завтра'];CL.step=1;hud();render();
  }
}
function milaTake(n){
  const r=G.reqs.find((q)=>q.n===n);if(!r||r.st!=='новая')return;
  r.st='в работе';r.who='Мила';G.newReq=Math.max(0,G.newReq-1);G.work++;hud();
  say('mila',styleOf('mila')==='game'?'ВЗЯЛА #'+n:styleOf('mila')==='goth'?'Беру. Тьма не ждёт.':styleOf('mila')==='strict'?'Принято в работу':'✋ Беру! ♥',1800);
  ev(`Мила взяла заявку № ${n}`);
  if(n===130){mark('req','№ 130 · Мила взяла',14.9,11.2,74);cbot('Мила подтвердила бронь. Ждём вас завтра в 9:00!',['Приехать за скутером']);}
  render();
}

/* ============ панель роли ============ */
const panel=$('#panel');
function setView(v){
  view=v;
  document.querySelectorAll('.rb[data-view]').forEach((b)=>b.setAttribute('aria-pressed',b.getAttribute('data-view')===v?'true':'false'));
  $('#hint').hidden=v!=='start';
  render();place();
  if(matchMedia('(max-width: 999px)').matches&&v!=='start')panel.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'});
}
function tasksBlock(id){
  const list=G.tasks.filter((t)=>t.to===id);
  const st=styleOf(id);
  const title={pony:'Мои дела ♥',game:'КВЕСТЫ',strict:'Поручения',goth:'Деяния'}[st];
  return `<h3>${title}</h3>`+(list.length?list.map((t)=>`<div class="card task"><span class="st">${t.st==='sent'?{pony:'новенькое',game:'НОВЫЙ',strict:'получено '+t.at,goth:'знак получен'}[st]:t.st==='work'?{pony:'делаю…',game:'В ПРОЦЕССЕ',strict:'в работе',goth:'вершится'}[st]:DONE[st]}</span>${esc(txtFor(t,st))}${t.st==='sent'?`<div class="pbs"><button class="pb" type="button" data-take="${t.n}">${{pony:'Беру ♥',game:'ПРИНЯТЬ',strict:'Принять',goth:'Принять'}[st]}</button></div>`:''}</div>`).join(''):`<p class="mut">${{pony:'Пока пусто — отдыхай ★',game:'НЕТ АКТИВНЫХ КВЕСТОВ',strict:'Поручений нет.',goth:'Покой. Пока.'}[st]} Задачу ставит владелец: переключитесь на него.</p>`);
}
function styleSwitch(id){
  return `<p class="mut" style="margin:0 0 6px">Стиль портала — выбирает сам сотрудник:</p><div class="stl">${Object.keys(STYLE_NAME).map((k)=>`<button type="button" data-style="${k}" aria-pressed="${styleOf(id)===k}">${STYLE_NAME[k]}</button>`).join('')}</div>`;
}
function roleBlock(id){
  const st=styleOf(id);
  if(id==='mila'){
    return `<h3>${{pony:'Заявочки',game:'ЗАЯВКИ',strict:'Заявки',goth:'Просьбы смертных'}[st]}</h3>`+G.reqs.map((r)=>`<div class="card"><b>№ ${r.n} · ${esc(r.what)}${r.mine?' (это вы)':''}</b><span class="mut">${r.st}${r.who!=='—'?' · '+r.who:''}</span>${r.st==='новая'&&r.n===130?`<div class="pbs"><button class="pb" type="button" data-req="130">✋ Взять в работу</button></div>`:''}</div>`).join('')+
     `<div class="pbs"><button class="pb pb--ghost" type="button" data-act="call">Звонок: новая бронь</button></div>`;
  }
  if(id==='tony'){
    const lvl=Math.floor(G.xp.tony/100);
    return `<h3>${{pony:'Мои скутеры',game:'ИНВЕНТАРЬ',strict:'Техника в сервисе',goth:'Железные души'}[st]}</h3>`+(st==='game'?`<div class="card"><span class="st">LVL ${lvl} · ${G.xp.tony} XP</span><div class="xp"><i style="width:${G.xp.tony%100}%"></i></div></div>`:'')+
     `<div class="card"><b>Yamaha NMAX № 22 на подъёмнике</b><span class="mut">замена масла${G.tonyOil?' · готово, запись в сервисной книжке':''}</span><div class="pbs"><button class="pb" type="button" data-act="oil"${G.tonyOil?' disabled':''}>${G.tonyOil?'Готово':'Ремонт готов'}</button></div></div>`;
  }
  if(id==='vera'){
    return `<h3>${{pony:'Денежки за день',game:'ЛУТ ЗА ДЕНЬ',strict:'Касса за день',goth:'Золото дня'}[st]}</h3><div class="card"><b>${fmt(G.cash)} ฿</b><span class="mut">наличные, переводы и терминал — три источника; залоги — отдельно${G.dayClosed?' · день закрыт, сошлось ✓':''}</span><div class="pbs"><button class="pb" type="button" data-act="close"${G.dayClosed?' disabled':''}>${G.dayClosed?'День закрыт':'Закрыть день'}</button></div></div>`;
  }
  if(id==='den'){
    return `<h3>${{pony:'Возвратики',game:'ВОЗВРАТЫ',strict:'Возвраты сегодня',goth:'Возвращения'}[st]}</h3><div class="card"><b>Yamaha NMAX № 21 · сдаёт клиент</b><span class="mut">осмотр, акт возврата, залог 3 000 ฿${G.denRet?' · принят, залог отдан':''}</span><div class="pbs"><button class="pb" type="button" data-act="ret"${G.denRet?' disabled':''}>${G.denRet?'Принят':'Принять возврат'}</button></div></div>`;
  }
  return '';
}
function render(){
  let h='',th='start';
  if(view==='start'){
    h=`<h2 class="pt">Демо-офис проката</h2><p>Так работает наш первый клиент: сайт, заявки, деньги и сотрудники на одной живой карте острова. Сыграйте за любого и посмотрите, что видит каждый.</p>
    <div class="picks"><button type="button" data-view="client"><b>За клиента</b><span>Напишите в чат, забронируйте скутер и заберите его. Ваша заявка появится в игре.</span></button>
    <button type="button" data-view="emp:mila"><b>За сотрудника</b><span>У каждого свой портал: пони, квесты, строгие поручения или готика.</span></button>
    <button type="button" data-view="owner"><b>За владельца</b><span>Весь бизнес на одном экране. Поставьте задачу и посмотрите, как её получат.</span></button></div>
    <p class="mut">Карту можно двигать и приближать. Нажмите на любого человека в офисе.</p><button class="pb" type="button" data-bot="game">Хочу так же — к консультанту</button>`;
  }else if(view==='client'){
    th='phone';
    const steps=['Написать','Бронь','Приехать','Уехать'];
    h=`<h3 style="margin-top:0">Вы — клиент проката</h3><p class="mut">Пишите как в WhatsApp и следите за сценой: там видно, что происходит в офисе.</p>
    <div class="ph"><div class="ph__top"><b>Демо-прокат</b><span>бот · отвечает сразу, днём и ночью</span></div>
    <div class="steps">${steps.map((s,i)=>`<span class="${i+1<=CL.step?'on':''}">${s}</span>`).join('')}</div>
    <div class="plog" id="plog">${CL.chat.map(([w,t])=>`<div class="m m--${w}">${esc(t)}</div>`).join('')}</div>
    <div class="chips">${CL.opts.map((o)=>`<button class="chip" type="button" data-c="${esc(o)}">${esc(o)}</button>`).join('')||'<span class="mut">…</span>'}</div></div>`;
  }else if(view==='owner'){
    th='owner';
    const t=lastSent;
    h=`<div class="eh"><span class="ava" style="--c:#C23A24">А</span><div><b>Алекс · владелец</b><span>Командный центр · видит всё строго и цифрами</span></div></div>
    <div class="kpi"><div><small>Касса сегодня</small><b>${fmt(G.cash)} ฿</b></div><div><small>Техника в работе</small><b>${G.fleet-G.free} из ${G.fleet}</b></div><div><small>Заявки</small><b>${G.newReq} / ${G.work}</b></div><div><small>Тревоги</small><b>${G.alerts.length}</b></div></div>
    <h3>Заявки по статусам</h3><div class="stt">${[['новые',G.newReq],['в работе',G.work],['бронь',3],['подтверждены',2],['в аренде',G.fleet-G.free],['завершены',6],['отказ',0]].map(([k,v])=>`<span><b>${v}</b>${k}</span>`).join('')}</div>
    <h3>Тревоги</h3>${G.alerts.length?G.alerts.map((a)=>`<div class="card"><b>${a.t}</b><span class="mut">${a.s}</span><div class="pbs"><button class="pb" type="button" data-assign="${a.to}"${activeTask(a.to)?' disabled':''}>Поручить ${STAFF[a.to].dat}</button></div></div>`).join(''):'<p class="mut">Тревог нет — всё под контролем.</p>'}
    <h3>Поставить задачу</h3><div class="card"><select class="sel" id="who" aria-label="Кому">${['tony','vera','mila','den'].map((k)=>`<option value="${k}">${STAFF[k].name} · ${TASK[k].plain} · до ${TASK[k].due}</option>`).join('')}</select><div class="pbs"><button class="pb" type="button" id="sendTask">Отправить задачу</button></div></div>
    ${t?`<h3 id="cmp">Одна задача — как её видят</h3><div class="split"><div style="background:#1C2130;border:1.5px solid #2B3245"><small>Вы отправили</small>Задача № ${t.n} · ${STAFF[t.to].name} · ${TASK[t.to].plain} · срок ${TASK[t.to].due}</div>${miniCard(t)}</div>`:''}
    <h3>Задачи</h3>${G.tasks.length?G.tasks.slice().reverse().map((x)=>`<div class="card"><b>№ ${x.n} · ${STAFF[x.to].name} · ${TASK[x.to].plain}</b><span class="mut">${x.st==='sent'?'отправлена '+x.at:x.st==='work'?'в работе':'выполнена '+x.end}</span></div>`).join(''):'<p class="mut">Задач пока нет.</p>'}
    <h3>Команда сейчас</h3>${['mila','tony','vera','den','max','liza'].map((k)=>`<div class="card"><b>${STAFF[k].name} · ${STAFF[k].role}</b><span class="mut">${where(k)}${STAFF[k].npc?'':' · стиль «'+STYLE_NAME[styleOf(k)]+'»'}</span></div>`).join('')}`;
  }else if(view.startsWith('emp:')){
    const id=view.slice(4),s=STAFF[id];th=styleOf(id);
    const deco={pony:' ♥ ★ ♥',game:'',strict:'',goth:' ✠'}[th];
    h=`<div class="eh"><span class="ava" style="--c:${s.shirt};color:${id==='vera'?'#111':'#fff'}">${s.name[0]}</span><div><b>${s.name}${deco}</b><span>${s.role} · портал в стиле «${STYLE_NAME[th]}»</span></div></div>
    ${styleSwitch(id)}${tasksBlock(id)}${roleBlock(id)}
    <p class="mut" style="margin-top:14px">Данные те же, что у всех. ${s.name} просто настроил${id==='mila'||id==='vera'?'а':''} портал под себя, а владелец видит всё строго.</p>`;
  }
  panel.className='panel th-'+th;
  panel.innerHTML=h;
  const pl=$('#plog');if(pl)pl.scrollTop=pl.scrollHeight;
}
function miniCard(t){
  const st=styleOf(t.to);
  const sty={pony:'background:#FFE3F1;color:#5A2245;font-family:Comfortaa,sans-serif;border:2px dashed #FFB8DA',game:"background:#0E0B22;color:#36F1FF;font-family:'Press Start 2P',monospace;font-size:9px;line-height:1.7;border:2px solid #36F1FF",strict:'background:#fff;color:#111;border:1px solid #111',goth:"background:#0D0B0E;color:#E9E1D3;font-family:'Cormorant SC',serif;font-size:15px;border:1px solid #C0182F"}[st];
  return `<div style="${sty}"><small style="font-family:Manrope,sans-serif">${STAFF[t.to].name} видит · ${STYLE_NAME[st]}</small>${esc(txtFor(t,st))}</div>`;
}
function where(k){
  const c=C[k];if(c.hidden)return 'на выезде';
  if(c.path.length)return 'идёт';
  const near=(n,r=1.2)=>Math.hypot(c.x-NODES[n][0],c.y-NODES[n][1])<r;
  if(near('smoke',1.6))return 'в курилке';
  if(near('coffee',.8))return 'у кофемашины';
  if(c.y>16.8&&c.x>16.8)return 'на парковке';
  if(c.x<10.2&&c.y>16.8)return 'в сервисе';
  if(c.x>18.8&&c.y<12.2)return 'в серверной';
  if(c.x>18.8)return 'в финансах';
  if(c.y<15.5)return 'в офисе';
  return 'у входа';
}
panel.addEventListener('click',(e)=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c){cAct(b.dataset.c);return;}
  if(b.dataset.take){const t=G.tasks.find((x)=>x.n===+b.dataset.take);if(t)take(t);return;}
  if(b.dataset.assign){assign(b.dataset.assign);return;}
  if(b.id==='sendTask'){assign($('#who').value);return;}
  if(b.dataset.style){const id=view.slice(4);STYLE[id]=b.dataset.style;say(id,{pony:'Так уютнее ♥',game:'СКИН ВЫБРАН',strict:'Стиль изменён.',goth:'Тьма мне к лицу.'}[b.dataset.style],1600);render();return;}
  if(b.dataset.req){milaTake(+b.dataset.req);return;}
  if(b.dataset.act==='call'){G.milaCall++;const n=130+G.milaCall;G.reqs.push({n,what:'Скутер на неделю · по телефону',who:'Мила',st:'в работе'});G.work++;hud();say('mila','Записала бронь ✓',1600);ev(`Мила записала бронь № ${n} по телефону`);render();return;}
  if(b.dataset.act==='oil'){G.tonyOil=true;G.free++;G.xp.tony+=20;hud();say('tony',styleOf('tony')==='game'?'NMAX #22 ГОТОВ +20 XP':'NMAX № 22 готов',1600);ev('NMAX № 22 после ремонта: снова свободен, запись в сервисной книжке');render();return;}
  if(b.dataset.act==='close'){G.dayClosed=true;hud();say('vera',styleOf('vera')==='strict'?'Касса сверена. Расхождений нет.':'Сошлось ✓',1800);ev(`День закрыт: ${fmt(G.cash)} ฿, касса сошлась`);render();return;}
  if(b.dataset.act==='ret'){G.denRet=true;G.free++;hud();say('den',styleOf('den')==='goth'?'Возвращён во тьму парковки.':'Возврат принят ✓',1800);ev('Возврат NMAX № 21: акт подписан, залог 3 000 ฿ отдан');render();return;}
});
const NPC_SAY={max:'Слежу за сервером и ботами. Аптайм 100%',liza:'Веду контент-завод и рекламу. Сегодня 3 поста',robot:'Я отвечаю клиентам в WhatsApp и Telegram днём и ночью'};
document.addEventListener('click',(e)=>{
  const sg=e.target.closest('[data-sign]');if(sg){$('#sign').classList.toggle('flip');return;}
  const v=e.target.closest('[data-view]');if(v){setView(v.getAttribute('data-view'));return;}
  const w=e.target.closest('[data-who]');if(w){const id=w.getAttribute('data-who');
    if(NPC_SAY[id]){say(id,NPC_SAY[id],2600);return;}
    if(STAFF[id]&&STAFF[id].guest){say(id,'Я гость с сайта: смотрю скутеры',2000);return;}
    setView(id==='boss'?'owner':id==='you'?'client':'emp:'+id);return;}
  const a=e.target.closest('[data-alert]');if(a){setView('owner');return;}
});

/* ============ живой офис: у каждого свои дела ============ */
const freeChar=(id)=>{const c=C[id];return !c.hidden&&!c.busy&&!c.rt&&!c.path.length&&!activeTask(id);};
const ACT={
  mila:[
    [['w','coffee'],['steam',3],['s','Кофе — и снова к заявкам',2600],['h']],
    [['w','show'],['s','Новый Click уже в шоуруме',2200],['h']],
    [['s','Отвечаю в WhatsApp: «Свободно, привезём к 12»',2600]],
    [['w','findoor'],['s','Вера, предоплата по № 131 пришла?',2000],['b','vera','Да, 2 100 ฿ ✓',1800],['h']]
  ],
  vera:[
    [['w','safe'],['s','Пересчитываю кассу',2400],['h']],
    [['w','boss'],['s','Алекс, отчёт за день',2000],['b','boss','Спасибо, Вера',1600],['h']],
    [['w','coffee'],['steam',3],['s','Капучино без сахара',2400],['h']]
  ],
  tony:[
    [['w','smoke'],['smoke',3],['s','Перекур',3000],['h']],
    [['w','rackG'],['s','Шины для NMAX — есть',2200],['h']],
    [['w','tires'],['s','Подкачал колёса',2000],['h']],
    [['w','lift'],['sparks',6],['s','Меняю масло на подъёмнике',2400]],
    [['w',[STALLS[3][0]+.1,STALLS[3][1]+1.2]],['s','Подготовка к выдаче: помыл, заправил, тормоза ✓',2800],['h']]
  ],
  den:[
    [['w','smoke'],['smoke',3],['s','Пять минут',2600],['h']],
    [['w',[STALLS[8][0]+.1,STALLS[8][1]+1.2]],['s','Осмотр после возврата ✓',2400],['h']],
    [['w','gate'],['s','Курьер выезжает через 10 минут',2000],['h']]
  ],
  boss:[
    [['w','coffee'],['steam',3],['s','Кофе и цифры дня',2400],['h']],
    [['w','srvdoor'],['s','Макс, как боты?',1800],['b','max','Аптайм 100%, ответили 312 клиентам',2400],['h']],
    [['w','garage'],['s','Тони, как NMAX?',1800],['b','tony','К вечеру будет готов',1800],['h']],
    [['w','findoor'],['s','Вера, как касса?',1800],['b','vera','Сходится ✓',1600],['h']],
    [['w','walkE'],['s','Парковка почти пустая — всё в аренде',2400],['h']]
  ],
  max:[
    [['w','rack'],['leds'],['s','Перезапустил бота ✓',2200],['h']],
    [['w','rack'],['sparks',4],['s','Переключил кабель',2000],['h']],
    [['s','Слежу за ботами: всё зелёное',2200]],
    [['w','coffee'],['steam',3],['s','Эспрессо для серверной',2200],['h']]
  ],
  liza:[
    [['flash'],['s','📸 Новый пост: «Скутер на неделю»',2600]],
    [['mega',6],['s','Скидка на неделю — 10%!',2400]],
    [['w','show'],['flash'],['s','Снимаю новый Click для рилс',2600],['h']],
    [['mega',5],['s','Первый день аренды — шлем в подарок',2400]]
  ]
};
const CREW=Object.keys(ACT);
async function routine(id){
  const tok={};C[id].rt=tok;
  for(const st of pick(ACT[id])){
    if(C[id].rt!==tok)return;
    const c=C[id];
    if(st[0]==='w')await walkTo(id,st[1]);
    else if(st[0]==='h')await walkTo(id,STAFF[id].home);
    else if(st[0]==='s')await say(id,st[1],st[2]);
    else if(st[0]==='b'){const o=C[st[1]];if(!o.busy&&!o.rt&&!o.hidden)await say(st[1],st[2],st[3]);}
    else if(st[0]==='steam')puffs(id,st[1],'steam',900);
    else if(st[0]==='smoke')puffs(id,st[1],'puff',1500);
    else if(st[0]==='sparks')sparksAt(c.x-.5,c.y-.6,22,st[1]);
    else if(st[0]==='leds')leds();
    else if(st[0]==='flash'){fx('flash',c.x,c.y,40,700);await wait(500);}
    else if(st[0]==='mega')rings(id,st[1]);
  }
  if(C[id].rt===tok){C[id].rt=null;C[id].cool=performance.now()+600+Math.random()*1800;}
}

/* ============ сцены процессов ============ */
const freeGuest=()=>GUESTS.find((id)=>C[id].hidden&&!C[id].busy);
function spawnGuest(){const id=freeGuest();if(!id)return null;const c=C[id];c.busy=true;c.x=NODES.gateOut[0]+R(-.3,.3);c.y=NODES.gateOut[1];c.hidden=false;return id;}
function bye(id){walkTo(id,'gateOut').then(()=>{C[id].hidden=true;C[id].busy=false;});}
const freeStall=()=>{const list=STALLS.map((_,i)=>i).filter((i)=>!stallOf[i]);return list.length?pick(list):null;};
const parked=()=>Object.values(V).filter((v)=>v.stall!=null&&stallOf[v.stall]===v.id&&v.st==='free'&&v!==V.mine);
const SC={
  async lead(){
    const g=spawnGuest();if(!g)return;
    const ch=pick(['💬 WhatsApp','✈️ Telegram','🌐 сайт']);
    say(g,ch,2200);
    await walkTo(g,[13.4,17.2]);
    await say('robot','Здравствуйте! Подберу скутер и посчитаю цену',2400);
    const n=++G.lastReq;G.newReq++;hud();
    await fly('✉️',[13.0,16.75,44],[14.9,11.2,56],900);
    ev(`Заявка № ${n} · ${ch.slice(3)}`);
    mark('lead','❗ № '+n,14.9,11.2,74);
    await wait(1600);
    if(freeChar('mila')||C.mila.rt){say('mila',styleOf('mila')==='pony'?'✋ Беру № '+n+' ♥':'✋ Беру № '+n,1800);G.newReq=Math.max(0,G.newReq-1);G.work++;hud();ev(`Мила взяла заявку № ${n}`);}
    await wait(1200);mark('lead','');
    if(Math.random()<.5){await walkTo(g,'sofa');await say(g,'Подожду здесь',1800);await wait(R(3000,6000));}
    bye(g);
  },
  async issue(){
    const list=parked();if(!list.length||!freeChar('den'))return;
    const g=spawnGuest();if(!g)return;
    const v=pick(list),s=STALLS[v.stall];
    claim('den');
    await walkTo(g,'show');await say(g,'Вот этот, белый — свободен?',2000);
    say('mila','Свободен. Оформим договор',1800);
    await walkTo(g,'cdesk');
    fx('flash',16.6,11.7,30,700);mark('deal','✍️ договор ✓',16.0,11.4,70);
    await say('mila','Договор по фото паспорта ✓',1800);mark('deal','');
    const price=pick([750,1050,1500,2100]);G.cash+=price;hud();
    fly('💵',[16.6,11.7,30],[21.55,12.7,30]);setTimeout(()=>fly('🔒',[16.6,11.7,30],[21.55,13.4,30]),400);
    ev(`Выдача: оплата ${fmt(price)} ฿ и залог 3 000 ฿ — в сейфы`);
    walkTo('den',[s[0]+.45,s[1]+1.25]);
    await walkTo(g,[s[0]-.1,s[1]+1.0]);
    await wait(400);fly('🔑',cpos('den'),cpos(g),700);fx('burst',s[0],s[1],20,700);await wait(800);
    C[g].hidden=true;C[g].busy=false;stallOf[v.stall]=null;setSt(v,'rent');G.free--;hud();
    walkTo('den','booth').then(()=>free('den'));
    await drive(v,lotOut(s[0]));
    v.renter=true;v.node='G';v.prev=null;delete v.stall;cruise(v);
    ev('Клиент уехал — техника в аренде');
  },
  async ret(){
    const list=Object.values(V).filter((v)=>v.renter&&v.kind==='bike'&&v.st==='rent'&&!v.hidden);
    const i=freeStall();if(!list.length||i==null||!freeChar('den'))return;
    const g=freeGuest();if(!g)return;
    C[g].busy=true;claim('den');
    const v=pick(list);v.tok=null;v.renter=false;stallOf[i]=v.id;
    const n=nearestRoad(v);v.path=[];
    await drive(v,roadPath(n,'G'));
    const s=STALLS[i];await drive(v,lotIn(s[0]));v.stall=i;
    C[g].x=s[0]-.1;C[g].y=s[1]+1.0;C[g].hidden=false;say(g,'Сдаю скутер',1600);
    await walkTo('den',[s[0]+.45,s[1]+1.25]);
    await say('den','🔍 Осмотр: царапин нет',2000);fx('flash',s[0],s[1],20,600);
    setSt(v,'free');G.free++;hud();
    walkTo('den','booth').then(()=>free('den'));
    await walkTo(g,'cdesk');
    mark('act','📄 акт возврата ✓',16.0,11.4,70);await say('mila','Акт подписан ✓',1600);mark('act','');
    await fly('🪙',[21.55,13.4,30],cpos(g,30),900);
    ev('Возврат: акт подписан, залог 3 000 ฿ отдан');
    say(g,'Спасибо, вернусь ещё!',1800);
    bye(g);
    setTimeout(()=>{if(Object.values(V).filter((x)=>x.renter&&!x.hidden).length<6)SC.issue();},6000);
  },
  async agent(){
    const v=V.agent;if(!v.hidden)return;
    const g=freeGuest();if(!g)return;C[g].busy=true;
    v.x=VN.exitS[0];v.y=VN.exitS[1];v.hidden=false;v.path=[];
    await drive(v,roadPath('exitS','G'));
    await drive(v,[[21,27.3],[21,24.6],[25.1,24.6],[25.1,16.3],[23.9,16.3]]);
    C[g].x=23.7;C[g].y=16.9;C[g].hidden=false;
    await say(g,'🤝 Я от агента',1800);
    const n=++G.lastReq;ev(`Заявка № ${n} от агента: клиент ждёт на диване`);G.newReq++;hud();
    await walkTo(g,'sofa');
    mark('ag','❗ № '+n,14.9,11.2,74);
    await wait(2200);mark('ag','');
    say('mila','✋ Беру № '+n,1600);G.newReq=Math.max(0,G.newReq-1);G.work++;hud();
    await walkTo(g,'cdesk');await say(g,'Беру Fortuner на неделю',2000);
    ev('Агенту начислится % после окончания аренды');
    await walkTo(g,[23.6,16.9]);C[g].hidden=true;C[g].busy=false;
    await drive(v,[[25.1,16.3],[25.1,24.6],[21,24.6],[21,27.3],[21,28.3]]);
    await drive(v,roadPath('G','exitS'));v.hidden=true;
  },
  async courier(){
    if(!freeChar('den'))return;
    claim('den');const v=V.cour;
    await walkTo('den',[24.6,26.9]);
    C.den.hidden=true;say('den','🛵 Доставка в Карон',1600);
    ev('Курьер: доставка скутера клиенту');
    await drive(v,[[24.6,27.3],[23.2,27.3],[21,27.3],[21,28.3]]);
    await drive(v,roadPath('G','exitE'));v.hidden=true;
    await wait(R(5000,9000));
    v.hidden=false;await drive(v,roadPath('exitE','G'));
    await drive(v,[[21,27.3],[23.2,27.3],[24.6,27.3],[24.6,26.2]]);
    C.den.x=24.6;C.den.y=26.9;C.den.hidden=false;
    ev('Курьер вернулся: доставка ✓');
    await walkTo('den','booth');free('den');
  },
  async repair(){
    if(!freeChar('tony'))return;
    claim('tony');
    await walkTo('tony','lift');
    say('tony','Ремонт: тормозные колодки',2000);
    await sparksAt(7.1,18.4,30,14);
    await say('tony','Готово ✓ — запись в сервисную книжку',2200);
    ev('Сервис: ремонт закрыт, техника снова свободна');
    setSt(V.lift,'free');await wait(2500);setSt(V.lift,'repair');
    free('tony');
  },
  async expense(){
    const who=pick(['tony','den'].filter(freeChar));if(!who)return;
    claim(who);
    await walkTo(who,'findoor');
    const sum=pick([450,850,1200]);
    await say(who,`🧾 Чек: ${who==='tony'?'масло и фильтр':'бензин'} ${sum} ฿`,2000);
    await fly('🧾',cpos(who,30),[20.0,13.2,26],800);
    say('vera','Внесла в расходы ✓',1600);G.cash-=sum;hud();ev(`Расход ${sum} ฿ по фото чека`);
    await walkTo(who,STAFF[who].home);free(who);
  },
  async smokeBreak(){
    const starter=pick(['tony','den'].filter(freeChar));if(!starter)return;
    const mates=['mila','max','boss'].filter(freeChar);const mate=mates.length?pick(mates):null;
    claim(starter);if(mate)claim(mate);
    say(starter,'Кто на перекур?',1600);
    await Promise.all([walkTo(starter,'smoke'),mate?walkTo(mate,'bench'):Promise.resolve()]);
    puffs(starter,6,'puff',1600);if(mate)puffs(mate,5,'steam',1000);
    await wait(1200);
    if(mate)await say(mate,pick(['Как выходные?','Кофе тут лучший','Сегодня все скутеры в деле']),2000);
    await say(starter,pick(['Норм. Завтра опять аншлаг','Ага','Пять минут — и в бой']),2000);
    await wait(R(3000,5000));
    await Promise.all([walkTo(starter,STAFF[starter].home),mate?walkTo(mate,STAFF[mate].home):Promise.resolve()]);
    free(starter);if(mate)free(mate);
  }
};
const SCW=[['lead',3],['issue',2],['ret',2],['agent',1],['courier',1],['repair',1],['expense',1],['smokeBreak',2]];
let scenes=0;
function runScene(){
  const total=SCW.reduce((s,x)=>s+x[1],0);let r=Math.random()*total,name='lead';
  for(const [n,w] of SCW){if((r-=w)<0){name=n;break;}}
  scenes++;SC[name]().catch(()=>{}).finally(()=>{scenes--;});
}

/* ============ запуск ============ */
buildWorld();drawDoor();makeChars();makeVehicles();
places.forEach((p)=>{const d=document.createElement('div');d.className='lab lab--place';d.textContent=p[0];$('#labs').appendChild(d);p.push(d);});
hud();render();
ev('Бот ночью ответил клиенту и забронировал скутер');ev('Мила взяла заявку № 128');
{
  const sc=$('#stage').parentElement;
  const z=document.createElement('div');z.className='zoom';
  z.innerHTML='<button type="button" data-z="1" aria-label="Приблизить">+</button><button type="button" data-z="-1" aria-label="Отдалить">−</button><button type="button" data-z="0" aria-label="К офису">⌂</button>';
  sc.appendChild(z);
  z.addEventListener('click',(e)=>{const b=e.target.closest('button');if(!b)return;const d=+b.dataset.z;
    if(!d){fitStage();return;}setScale(S0*(d>0?1.25:.8));});
}
new ResizeObserver(fitStage).observe($('#stage'));
{const st=$('#stage');let drag=null;
 st.addEventListener('pointerdown',(e)=>{if(e.pointerType!=='mouse'||e.target.closest('.lab,.chg,.al,[data-sign]'))return;drag={x:e.clientX,y:e.clientY,l:st.scrollLeft,t:st.scrollTop};st.style.cursor='grabbing';});
 addEventListener('pointermove',(e)=>{if(!drag)return;st.scrollLeft=drag.l-(e.clientX-drag.x);st.scrollTop=drag.t-(e.clientY-drag.y);});
 addEventListener('pointerup',()=>{drag=null;st.style.cursor='';});
 st.addEventListener('wheel',(e)=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();setScale(S0*(e.deltaY<0?1.1:.9));},{passive:false});
 st.addEventListener('scroll',place,{passive:true});}
let visible=true;
new IntersectionObserver(([e])=>{visible=e.isIntersecting;},{threshold:0}).observe($('#game'));
let last=performance.now(),acc=0;
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  if(visible){step(dt);place();}
  acc+=dt;if(acc>=1.5){acc=0;G.min++;const k=$('#clk');if(k)k.textContent=clock();}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if(!reduce){
  Object.values(V).filter((v)=>v.renter).forEach((v,i)=>setTimeout(()=>cruise(v),i*400));
  setInterval(()=>{if(!visible)return;
    const now=performance.now();
    const busyNow=CREW.filter((id)=>C[id].rt||C[id].path.length).length;
    if(busyNow<3){const list=CREW.filter((id)=>{const c=C[id];return freeChar(id)&&(!c.cool||now>c.cool);});if(list.length)routine(pick(list));}
  },500);
  setInterval(()=>{if(visible&&scenes<2)runScene();},3500);
  setTimeout(()=>{if(visible)runScene();},1200);
  setInterval(()=>{$('#sign').classList.toggle('flip');},6500);
  setInterval(()=>{G.online=Math.max(3,Math.min(16,G.online+Math.round(R(-2,2))));const o=$('#onsite');if(o)o.textContent=G.online;},4000);
}
autoplay($('#game'),()=>{},6000,null,$('#game').querySelector('.gm'));
}
