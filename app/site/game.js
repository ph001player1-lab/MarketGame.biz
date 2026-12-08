// Демо-офис проката: живая карта, роли, путь клиента.
{
const $=(s)=>document.querySelector(s);
const esc=(t)=>String(t).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=(n)=>n.toLocaleString('ru-RU').replace(/ /g,' ');
const wait=(ms)=>new Promise((r)=>setTimeout(r,reduce?Math.min(ms,250):ms));

const {autoplay,openBot}=window.MG;
/* ============ мир: изометрия ============ */
const P=(x,y,z=0)=>[(x-y)*32,(x+y)*16-z];
const pts=(a)=>a.map((p)=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
const poly=(a,f,e='')=>`<polygon points="${pts(a)}" fill="${f}" ${e}/>`;
const quad=(x0,y0,x1,y1,f,z=0)=>poly([P(x0,y0,z),P(x1,y0,z),P(x1,y1,z),P(x0,y1,z)],f);
const box=(x0,y0,x1,y1,h,t,l,r,z=0)=>poly([P(x0,y1,z),P(x1,y1,z),P(x1,y1,z+h),P(x0,y1,z+h)],l)+poly([P(x1,y0,z),P(x1,y1,z),P(x1,y1,z+h),P(x1,y0,z+h)],r)+poly([P(x0,y0,z+h),P(x1,y0,z+h),P(x1,y1,z+h),P(x0,y1,z+h)],t);
const VB={x:-560,y:-80,w:1250,h:690};
const objs=[];
const add=(k,s)=>objs.push([k,s]);
let seed=7;
const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

function house(x,y,w,roof){
  const h=24,a=P(x+w/2,y+w/2,h+20);
  add(x+y+2*w,box(x,y,x+w,y+w,h,'#FBF7EF','#EFE7D7','#DCD1BC')+
   poly([P(x,y+w,h),P(x+w,y+w,h),a],roof)+poly([P(x+w,y,h),P(x+w,y+w,h),a],roof,'opacity=".78"')+
   poly([P(x+w*.4,y+w,0),P(x+w*.6,y+w,0),P(x+w*.6,y+w,13),P(x+w*.4,y+w,13)],'#8B6B4B')+
   poly([P(x+w,y+w*.3,10),P(x+w,y+w*.6,10),P(x+w,y+w*.6,19),P(x+w,y+w*.3,19)],'#BFE3F2'));
}
function palm(x,y){
  const [X,Y]=P(x,y);
  let s=`<ellipse cx="${X+10}" cy="${Y+2}" rx="16" ry="6" fill="rgba(0,40,20,.18)"/><path d="M${X} ${Y}Q${X-6} ${Y-26} ${X+3} ${Y-52}" stroke="#9A7552" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  for(let i=0;i<6;i++){const a=i*60+rnd()*20;s+=`<ellipse cx="${X+3}" cy="${Y-52}" rx="22" ry="6" fill="${i%2?'#2E9A55':'#26874A'}" transform="rotate(${a} ${X+3} ${Y-52}) translate(16 0)"/>`;}
  add(x+y+.4,s);
}
const U=(a,b)=>[a*.894,a*.447-b];
function scootSVG(col){
  const p=(l)=>pts(l.map((q)=>U(q[0],q[1])));
  return `<ellipse cx="0" cy="1" rx="13" ry="5" fill="rgba(0,0,0,.22)"/>`+
   `<ellipse cx="${U(-8,0)[0]}" cy="${U(-8,0)[1]}" rx="4" ry="3.2" fill="#1C1C22"/><ellipse cx="${U(8,0)[0]}" cy="${U(8,0)[1]}" rx="4" ry="3.2" fill="#1C1C22"/>`+
   `<polygon points="${p([[-11,3],[7,3],[7,6],[-11,9]])}" fill="${col}"/><polygon points="${p([[-11,6],[-2,6],[-2,11],[-11,11]])}" fill="${col}"/>`+
   `<polygon points="${p([[-10,11],[-3,11],[-3,13],[-10,13]])}" fill="#222"/><polygon points="${p([[6,3],[9,3],[10,17],[7,17]])}" fill="${col}"/>`+
   `<line x1="${U(6,17)[0]}" y1="${U(6,17)[1]}" x2="${U(12,17)[0]}" y2="${U(12,17)[1]}" stroke="#222" stroke-width="2.2" stroke-linecap="round"/>`;
}
function car(x,y,col){
  add(x+y+2.2,box(x,y,x+1.5,y+.72,11,col,col,'rgba(0,0,0,.25)',3)+box(x+.35,y+.08,x+1.1,y+.64,9,'#2B3444','#BFE3F2','#9CC6D6',14)+
   `<ellipse cx="${P(x+.3,y+.72)[0]}" cy="${P(x+.3,y+.72)[1]-3}" rx="5" ry="4" fill="#1C1C22"/><ellipse cx="${P(x+1.2,y+.72)[0]}" cy="${P(x+1.2,y+.72)[1]-3}" rx="5" ry="4" fill="#1C1C22"/>`);
}
function buildWorld(){
  let g='';
  g+=quad(-6,-6,26,22,'#1D5E93')+quad(-1.5,-1.5,21.6,17.8,'#2A7FB8');
  g+=quad(-.1,-.1,20.4,16.4,'#EED9A8')+quad(.6,.6,19.7,15.7,'#7BC46A');
  for(let i=0;i<40;i++){const x=1+rnd()*18,y=1+rnd()*14;const [X,Y]=P(x,y);g+=`<ellipse cx="${X}" cy="${Y}" rx="${6+rnd()*10}" ry="${3+rnd()*4}" fill="#6CB55D" opacity=".7"/>`;}
  g+=quad(.6,8.6,19.7,10,'#4B4F5A')+quad(16.2,.6,17.6,15.7,'#4B4F5A');
  const dash=(a,b)=>`<line x1="${P(...a)[0]}" y1="${P(...a)[1]}" x2="${P(...b)[0]}" y2="${P(...b)[1]}" stroke="#E8E4D8" stroke-width="2.5" stroke-dasharray="14 12"/>`;
  g+=dash([.6,9.3],[16.2,9.3])+dash([17.6,9.3],[19.7,9.3])+dash([16.9,.6],[16.9,8.6])+dash([16.9,10],[16.9,15.7]);
  g+=quad(2.4,10.8,15.6,13.95,'#5A5F6B');
  for(let x=2.4;x<=15.7;x+=.78){g+=`<line x1="${P(x,10.95)[0]}" y1="${P(x,10.95)[1]}" x2="${P(x,11.85)[0]}" y2="${P(x,11.85)[1]}" stroke="#D9D6CC" stroke-width="1.4"/><line x1="${P(x,12.0)[0]}" y1="${P(x,12.0)[1]}" x2="${P(x,12.9)[0]}" y2="${P(x,12.9)[1]}" stroke="#D9D6CC" stroke-width="1.4"/>`;}
  g+=quad(3,2,11,8,'#E2C08F');
  for(let i=4;i<11;i++)g+=`<line x1="${P(i,2)[0]}" y1="${P(i,2)[1]}" x2="${P(i,8)[0]}" y2="${P(i,8)[1]}" stroke="#D4AE78" stroke-width="1"/>`;
  for(let j=3;j<8;j++)g+=`<line x1="${P(3,j)[0]}" y1="${P(3,j)[1]}" x2="${P(11,j)[0]}" y2="${P(11,j)[1]}" stroke="#D4AE78" stroke-width="1"/>`;
  g+=quad(11,2,15.6,7,'#C9CCD2')+quad(4.8,8,6.2,8.6,'#D8D2C4')+quad(12.4,7,13.6,8.6,'#B9BCC3');
  /* стены офиса и сервиса */
  add(1,box(3,1.82,11,2,46,'#F4EFE6','#F4EFE6','#DDD5C6'));
  add(1.1,[3.5,5.6,7.6].map((a)=>poly([P(a,2,15),P(a+1.3,2,15),P(a+1.3,2,38),P(a,2,38)],'#BFE3F2')).join(''));
  add(1,box(2.82,2,3,8,46,'#F4EFE6','#DDD5C6','#EDE6D8'));
  add(1.1,[3.4,5.8].map((b)=>poly([P(3,b,15),P(3,b+1.4,15),P(3,b+1.4,38),P(3,b,38)],'#BFE3F2')).join(''));
  add(1,box(11,1.82,15.6,2,40,'#E3E5EA','#E3E5EA','#C7CAD1'));
  add(1.1,poly([P(11.6,2,26),P(15,2,26),P(15,2,36),P(11.6,2,36)],'#C23A24'));
  add(9,box(15.6,2,15.78,7,40,'#E3E5EA','#C7CAD1','#B8BCC4'));
  /* мебель */
  add(6.6,box(3.4,2.4,4.6,2.9,12,'#fff','#E3DED3','#CFC8BA')+box(3.8,2.45,4.25,2.6,11,'#2A2D3A','#2A2D3A','#1F222C',12));
  add(9.4,box(3,4.15,5.1,4.3,30,'rgba(190,230,245,.6)','rgba(170,220,240,.45)','rgba(150,200,225,.45)'));
  add(7.2,box(4.95,2,5.1,4.3,30,'rgba(190,230,245,.6)','rgba(170,220,240,.45)','rgba(150,200,225,.45)'));
  add(11.8,box(6.6,3,8.2,3.6,12,'#fff','#E3DED3','#CFC8BA')+box(7.2,3.05,7.7,3.2,11,'#2A2D3A','#2A2D3A','#1F222C',12));
  add(12.6,box(6.6,5,7.8,5.6,12,'#fff','#E3DED3','#CFC8BA')+box(7,5.05,7.45,5.2,11,'#2A2D3A','#2A2D3A','#1F222C',12));
  add(16,box(8.8,5.2,10.2,5.8,12,'#fff','#E3DED3','#CFC8BA')+box(9.3,5.25,9.8,5.4,11,'#2A2D3A','#2A2D3A','#1F222C',12));
  let leds='';for(let i=0;i<5;i++)for(let j=0;j<3;j++){const [X,Y]=P(9.95+j*.22,2.75,12+i*7);leds+=`<rect x="${X}" y="${Y}" width="3" height="2" fill="${(i+j)%3?'#5FE08F':'#5AB8FF'}"/>`;}
  add(12.9,box(9.8,2.15,10.6,2.75,50,'#3A3F52','#2A2E3D','#20232F')+leds);
  add(12.6,box(4.2,6.05,6.6,6.5,16,'#fff','#E5E0D6','#CFC8BA')+box(5.6,6.1,5.9,6.3,7,'#2A2D3A','#2A2D3A','#1F222C',16));
  add(9.4,box(3.05,4.8,3.2,6.3,17,'#278E85','#2FA59A','#278E85')+box(3.2,4.8,3.65,6.3,9,'#2FA59A','#278E85','#1F756D'));
  /* кофейный уголок у задней стены */
  add(12.1,box(8.3,2.1,9.5,2.6,14,'#fff','#E3DED3','#CFC8BA')+box(8.5,2.16,8.95,2.48,16,'#2A2D3A','#3A3F52','#20232F',14)+`<circle cx="${P(8.95,2.36,24)[0]-3}" cy="${P(8.95,2.36,24)[1]}" r="2.2" fill="#FF4D3A"/>`+box(9.1,2.2,9.3,2.4,5,'#fff','#F2EDE4','#DCD5C8',14)+box(9.12,2.22,9.28,2.38,1,'#6B3E1F','#6B3E1F','#6B3E1F',19));
  /* курилка у входа: плитка, скамейка, пепельница */
  add(.5,quad(8.45,8.02,10.45,8.58,'#C9C2B2'));
  add(18.2,box(8.7,8.1,9.9,8.3,6,'#8B6B4B','#7A5C3F','#6A4F36'));
  add(18.6,box(10.05,8.16,10.24,8.36,12,'#9AA0AA','#7E848E','#6B717B'));
  add(18.2,box(10.5,7.3,10.8,7.6,8,'#C07A4C','#C07A4C','#A4653C')+`<ellipse cx="${P(10.65,7.45,22)[0]}" cy="${P(10.65,7.45,22)[1]}" rx="11" ry="8" fill="#2E9A55"/>`);
  add(17.6,box(12.4,3,13.8,4,5,'#F2C230','#D9A91C','#BF9515'));
  add(16.8,box(14.6,2.15,15.4,2.6,34,'#8A95A8','#6F7A8C','#5D6778'));
  add(18,box(11.4,5.6,11.9,6,10,'#C23A24','#A92F1C','#8E2616'));
  add(26.8,box(14.8,11.15,15.5,11.85,26,'#F4EFE6','#E3DBCB','#CFC5B2')+box(14.7,11.05,15.6,11.95,4,'#C23A24','#A12E1B','#8E2616',26));
  /* скутеры на парковке */
  const cols=['#C23A24','#2F6FB0','#F4F2EC','#1C1C22','#F2C230','#2FA59A'];
  for(let r=0;r<2;r++)for(let i=0;i<16;i++){
    const x=3.0+i*.78,y=r?12.45:11.4;
    if(r===1&&(i===4||i===15))continue;
    const [X,Y]=P(x,y);add(x+y,`<g transform="translate(${X} ${Y})">${scootSVG(cols[(i*3+r)%6])}</g>`);
  }
  add(17.1,`<g transform="translate(${P(13.1,3.5,5)[0]} ${P(13.1,3.5,5)[1]})">${scootSVG('#2F6FB0')}</g>`);
  [3.2,5.2,7.2,9.2,11.2,13.2].forEach((x,i)=>car(x,13.3,['#2F6FB0','#F4F2EC','#C23A24','#1C1C22','#7A8796','#F2C230'][i]));
  /* дома и пальмы */
  house(.9,2.4,1.4,'#E0533D');house(.9,5.2,1.4,'#4E7FD0');house(.9,11.2,1.3,'#8E5BD0');
  house(18.1,1.6,1.3,'#F08A3C');house(18.1,4.6,1.3,'#2FA59A');house(18.1,11.4,1.3,'#D04F7A');house(18.1,13.9,1.2,'#4E7FD0');
  house(3.4,14.3,1.2,'#2FA59A');house(6.6,14.3,1.2,'#F08A3C');house(9.8,14.3,1.2,'#E0533D');house(13,14.3,1.2,'#8E5BD0');
  [[2.2,7.6],[1.4,8.2],[6.2,1.1],[9.4,1.1],[13.2,.9],[15.9,7.8],[1.6,13.6],[15.8,14.4],[19.2,8.2],[19,10.6]].forEach((p)=>palm(p[0],p[1]));
  objs.sort((a,b)=>a[0]-b[0]);
  $('#svg').innerHTML=`<g>${g}${objs.map((o)=>o[1]).join('')}</g><g id="movers"></g><g id="chars"></g>`;
  $('#svg').setAttribute('viewBox',`${VB.x} ${VB.y} ${VB.w} ${VB.h}`);
}

/* ============ персонажи ============ */
const STYLE_NAME={pony:'Розовые пони',game:'Игровой',strict:'Строгий',goth:'Готика'};
const STAFF={
  boss:{name:'Алекс',dat:'Алексу',role:'владелец',style:'owner',home:[4,3.55],shirt:'#C23A24',hair:'#3A2A22',skin:'#E2B48F',pants:'#20232D',acc:'tie'},
  mila:{name:'Мила',dat:'Миле',role:'менеджер',style:'pony',home:[7.4,4.25],shirt:'#FF5FAE',hair:'#6B3A1F',skin:'#F1C7A8',pants:'#3B3B4F',acc:'bow'},
  tony:{name:'Тони',dat:'Тони',role:'механик',style:'game',home:[12.8,5.2],shirt:'#2F6FB0',hair:'#1E1E1E',skin:'#C98E6B',pants:'#2A2A2A',acc:'cap'},
  vera:{name:'Вера',dat:'Вере',role:'бухгалтер',style:'strict',home:[9.5,6.45],shirt:'#E9E6DE',hair:'#B98A4E',skin:'#F3D2B8',pants:'#2B2B33',acc:'glasses'},
  den:{name:'Дэн',dat:'Дэну',role:'выдача и возврат',style:'goth',home:[15.15,12.6],shirt:'#1A1A1F',hair:'#0B0B0E',skin:'#EADBCD',pants:'#121216',acc:'long'},
  you:{name:'Вы',dat:'вам',role:'клиент',style:'you',home:[17,15.6],shirt:'#F2C230',hair:'#2B2018',skin:'#E8BE98',pants:'#2F6FB0',acc:'none',hidden:true}
};
const ORDER=['boss','mila','tony','vera','den','you'];
function charSVG(c){
  const acc={
    tie:'<path d="M0 -30L-2.2 -24L0 -16L2.2 -24Z" fill="#17171B"/>',
    bow:'<path d="M6 -44l5 -3v6zM6 -44l-1 -5 6 2z" fill="#FF2E93"/><path d="M6 -40Q12 -34 9 -26" stroke="'+c.hair+'" stroke-width="4" fill="none" stroke-linecap="round"/>',
    cap:'<path d="M-7.5 -40Q0 -51 7.5 -40Z" fill="#C23A24"/><rect x="2" y="-41.5" width="9" height="3" rx="1.5" fill="#C23A24"/>',
    glasses:'<circle cx="-2.7" cy="-37" r="2.4" fill="none" stroke="#222" stroke-width="1.3"/><circle cx="2.7" cy="-37" r="2.4" fill="none" stroke="#222" stroke-width="1.3"/>',
    long:'<path d="M-7 -40Q-9 -30 -6 -24M7 -40Q9 -30 6 -24" stroke="'+c.hair+'" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-2.5" cy="-36" r="1" fill="#C0182F"/>',
    none:''
  }[c.acc];
  return `<ellipse cx="0" cy="0" rx="9" ry="4" fill="rgba(0,0,0,.28)"/>`+
   `<rect x="-5" y="-14" width="4" height="14" rx="1.6" fill="${c.pants}"/><rect x="1" y="-14" width="4" height="14" rx="1.6" fill="${c.pants}"/>`+
   `<rect x="-7.5" y="-31" width="15" height="19" rx="6" fill="${c.shirt}" stroke="rgba(0,0,0,.25)"/>`+
   `<circle cx="0" cy="-37" r="7" fill="${c.skin}"/><path d="M-7.2 -38Q-7 -46.5 0 -46.5Q7 -46.5 7.2 -38Q4 -42.5 0 -42.5Q-4 -42.5 -7.2 -38Z" fill="${c.hair}"/>`+acc;
}
const C={};
function makeChars(){
  const g=$('#chars');
  g.innerHTML=ORDER.map((id)=>`<g class="chg" id="c-${id}" data-who="${id}">${charSVG(STAFF[id])}</g>`).join('');
  ORDER.forEach((id)=>{
    const s=STAFF[id];
    C[id]={id,x:s.home[0],y:s.home[1],path:[],done:null,hidden:!!s.hidden,el:$('#c-'+id),lab:null,say:null,sayT:0};
    const lab=document.createElement('div');
    lab.className='lab';lab.setAttribute('data-who',id);
    lab.innerHTML=`${s.name}<span>${s.role}</span>`;
    $('#labs').appendChild(lab);C[id].lab=lab;
    const say=document.createElement('div');say.className='say';say.hidden=true;$('#labs').appendChild(say);C[id].say=say;
  });
}
/* скутеры, которые ездят */
const V={};
function makeVehicles(){
  const g=$('#movers');
  [['mine',6.12,12.45,'#F2C230',false],['back',16.9,.6,'#7A5BD0',true]].forEach(([id,x,y,col,hid])=>{
    g.insertAdjacentHTML('beforeend',`<g id="v-${id}">${scootSVG(col)}</g>`);
    V[id]={x,y,path:[],done:null,hidden:hid,el:$('#v-'+id),home:[x,y]};
  });
}
/* --- движение --- */
function go(o,path,speed=2.6){
  return new Promise((res)=>{
    if(reduce){const l=path[path.length-1];o.x=l[0];o.y=l[1];o.path=[];res();return;}
    o.path=path.slice();o.speed=speed;o.done=res;
  });
}
const walk=(id,path)=>go(C[id],path);
function say(id,text,ms=2200){
  const c=C[id];c.say.textContent=text;c.say.className='say say--'+styleOf(id);c.say.hidden=false;c.sayT=performance.now()+(reduce?Math.max(ms,1800):ms);
  return wait(ms);
}
let S0=1,lastOrder='';
function toPx(X,Y){return [(X-VB.x)*S0,(Y-VB.y)*S0];}
const marks={};
function mark(key,text,x,y,z){
  if(!text){if(marks[key]){marks[key].remove();delete marks[key];}return;}
  if(!marks[key]){marks[key]=document.createElement('div');marks[key].className='mark';$('#labs').appendChild(marks[key]);}
  marks[key].textContent=text;marks[key].dataset.p=[x,y,z].join(',');
}
function place(){
  const now=performance.now();
  const order=ORDER.slice().sort((a,b)=>(C[a].x+C[a].y)-(C[b].x+C[b].y));
  order.forEach((id)=>{
    const c=C[id];
    const [X,Y]=P(c.x,c.y);
    c.el.setAttribute('transform',`translate(${X.toFixed(1)} ${Y.toFixed(1)})`);
    c.el.style.display=c.hidden?'none':'';
    const [px,py]=toPx(X,Y-50);
    c.lab.style.left=px+'px';c.lab.style.top=py+'px';c.lab.hidden=c.hidden;
    c.lab.classList.toggle('lab--me',view==='emp:'+id||(view==='owner'&&id==='boss')||(view==='client'&&id==='you'));
    if(!c.say.hidden&&now>c.sayT)c.say.hidden=true;
    c.say.style.left=px+'px';c.say.style.top=(py-26)+'px';
  });
  const ok=order.join();if(ok!==lastOrder){lastOrder=ok;const g=$('#chars');order.forEach((id)=>g.appendChild(C[id].el));}
  Object.values(V).forEach((v)=>{const [X,Y]=P(v.x,v.y);v.el.setAttribute('transform',`translate(${X.toFixed(1)} ${Y.toFixed(1)})`);v.el.style.display=v.hidden?'none':'';});
  Object.values(marks).forEach((m)=>{const [x,y,z]=m.dataset.p.split(',').map(Number);const [X,Y]=P(x,y,z);const [px,py]=toPx(X,Y);m.style.left=px+'px';m.style.top=py+'px';});
  places.forEach((p)=>{const [X,Y]=P(p[1],p[2],p[3]);const [px,py]=toPx(X,Y);p[4].style.left=px+'px';p[4].style.top=py+'px';});
}
const places=[['Демо-прокат',6.4,2,70],['Сервис',13.3,2,58],['Парковка',9.2,14.2,0],['Серверная',10.4,2.4,84],['Кофе',8.75,2.35,28],['Курилка',9.5,8.3,22]];
function step(dt){
  [...Object.values(C),...Object.values(V)].forEach((o)=>{
    if(!o.path.length)return;
    const [tx,ty]=o.path[0];const dx=tx-o.x,dy=ty-o.y,d=Math.hypot(dx,dy),s=o.speed*dt;
    if(d<=s){o.x=tx;o.y=ty;o.path.shift();if(!o.path.length&&o.done){const f=o.done;o.done=null;f();}}
    else{o.x+=dx/d*s;o.y+=dy/d*s;}
  });
}
function fitStage(){
  const st=$('#stage'),W=st.clientWidth,H=st.clientHeight;
  const fit=Math.min(W/VB.w,H/VB.h);
  /* на компьютере остров крупнее рамки: центр — офис, края можно подвинуть мышью */
  S0=W<700?Math.max(fit,.6):Math.min(W/(VB.w*.8),H/VB.h);
  const w=$('#world');w.style.width=VB.w*S0+'px';w.style.height=VB.h*S0+'px';
  const [X,Y]=P(9,6.5);st.scrollLeft=(X-VB.x)*S0-W/2;st.scrollTop=(Y-VB.y)*S0-H/2;
  place();
}

/* ============ состояние бизнеса ============ */
const G={min:10*60,cash:48200,newReq:1,work:4,free:33,fleet:48,dayClosed:false,
  alerts:[{id:'a19',t:'Не вернули вовремя: Honda ADV № 19',s:'аренда закончилась вчера в 18:00 · поручить Дэну',to:'den'},{id:'a129',t:'Заявка № 129: 3 ч без ответа',s:'клиент ждёт звонка · поручить Миле',to:'mila'}],
  reqs:[{n:128,what:'Скутер на 3 дня',who:'Мила',st:'в работе'},{n:129,what:'Авто на 5 дней · ждёт звонка',who:'—',st:'новая'}],
  tasks:[],nextTask:41,xp:{tony:320,mila:0,vera:0,den:0},events:[],tonyOil:false,denRet:false,milaCall:0};
const STYLE={};ORDER.forEach((id)=>STYLE[id]=STAFF[id].style);
const styleOf=(id)=>STYLE[id];
const clock=()=>String(Math.floor(G.min/60)%24).padStart(2,'0')+':'+String(G.min%60).padStart(2,'0');
function ev(text){G.events.push([clock(),text]);drawFeed();}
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
  const id=t.to;C[id].rt=null;C[id].busy=true;
  if(id==='mila'){await say('mila','Звоню по заявке № 129…',2400);G.reqs[1].st='в работе';G.reqs[1].who='Мила';G.reqs[1].what='Авто на 5 дней';G.newReq=Math.max(0,G.newReq-1);G.work++;await say('mila','Договорились ✓',1500);}
  if(id==='vera'){await say('vera','Сверяю кассу…',2400);await say('vera','Сошлось ✓',1500);}
  if(id==='tony'){await walk('tony',[[12.8,8.3],[9.25,9.3],[9.25,11.05]]);await say('tony','Проверяю тормоза…',2400);await say('tony','Тормоза ✓',1200);await walk('tony',[[9.25,9.3],[12.8,8.3],STAFF.tony.home]);}
  if(id==='den'){await walk('den',[[16.9,12.6],[16.9,.7]]);C.den.hidden=true;await wait(1800);
    const v=V.back;v.hidden=false;v.x=16.9;v.y=.7;C.den.hidden=false;C.den.x=16.9;C.den.y=.75;
    await Promise.all([go(v,[[16.9,12.45],[14.7,12.45]],2.8),go(C.den,[[16.9,12.5],[14.75,12.5]],2.8)]);
    G.free++;await walk('den',[STAFF.den.home]);}
  C[id].busy=false;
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
    await cbot(`${CL.model} на 3 дня — ${fmt(CL.price)} ฿. Бронирую на завтра, 9:00?`,['Да, бронируйте']);return;}
  if(o==='Да, бронируйте'){
    CL.step=2;G.reqs.push({n:130,what:`${CL.model} · 3 дня`,who:'—',st:'новая',mine:true});G.newReq++;hud();
    mark('req','№ 130 · это вы',5.4,6.2,64);ev(`Заявка № 130 из чата: ${CL.model}`);
    await cbot('Заявка № 130 у менеджера. Подтвердим в течение часа.\nСмотрите в игру: ваша заявка уже над офисом.');
    say('mila','Новая заявка № 130!',2000);
    setTimeout(()=>{if(view!=='emp:mila')milaTake(130);},2600);
    return;
  }
  if(o==='Приехать за скутером'){
    CL.step=3;C.you.hidden=false;C.you.x=17;C.you.y=15.6;
    C.mila.rt=null;C.mila.busy=true;
    walk('mila',[[7.4,5.0],[5.4,5.5]]);
    await walk('you',[[16.9,9.3],[5.5,9.3],[5.5,7.2]]);
    say('mila','Паспорт, пожалуйста',1800);
    await cbot('Вы на месте! Сфотографируйте паспорт — договор заполнится сам.',['Отправить фото паспорта']);return;
  }
  if(o==='Отправить фото паспорта'){
    ev('Фото паспорта → договор № 0413 заполнен');await say('mila','Договор проверила ✓',1500);
    await cbot(`Договор № 0413 готов. Оплата ${fmt(CL.price)} ฿ — наличными или переводом?`,['Наличными','Переводом']);return;
  }
  if(o==='Наличными'||o==='Переводом'){
    G.cash+=CL.price;G.free--;G.work=Math.max(0,G.work-1);hud();ev(`Оплата ${fmt(CL.price)} ฿ · ${o==='Наличными'?'наличные':'перевод'}`);
    const r=G.reqs.find((q)=>q.n===130);if(r){r.st='выдан';}
    mark('req','');
    await cbot('Спасибо! Ключи у вас. Хорошей дороги!');
    CL.step=4;
    walk('mila',[[5.6,5],[STAFF.mila.home[0],STAFF.mila.home[1]]]).then(()=>{C.mila.busy=false;});
    await walk('you',[[5.5,9.3],[6.12,12.0]]);
    const v=V.mine;
    await Promise.all([go(v,[[6.12,9.35],[16.95,9.35],[16.95,.7]],3.2),go(C.you,[[6.12,9.4],[16.95,9.4],[16.95,.75]],3.2)]);
    C.you.hidden=true;v.hidden=true;
    ev('Клиент уехал на скутере');
    await cbot('Вот и весь путь клиента: пара сообщений и две минуты у стойки.\nА Мила всё это время работала в своём портале. Посмотрите её сторону — или узнайте, как сделать так же у вас.',['Посмотреть сторону Милы','Хочу так же у себя','Пройти ещё раз']);
    return;
  }
  if(o==='Посмотреть сторону Милы'){setView('emp:mila');return;}
  if(o==='Хочу так же у себя'){openBot('');return;}
  if(o==='Пройти ещё раз'){
    const v=V.mine;v.hidden=false;v.x=v.home[0];v.y=v.home[1];G.free++;G.reqs=G.reqs.filter((q)=>q.n!==130);
    CL.chat=[['bot','Здравствуйте! Это Демо-прокат на острове. Чем помочь?']];CL.opts=['Нужен скутер на завтра'];CL.step=1;hud();render();
  }
}
function milaTake(n){
  const r=G.reqs.find((q)=>q.n===n);if(!r||r.st!=='новая')return;
  r.st='в работе';r.who='Мила';G.newReq=Math.max(0,G.newReq-1);G.work++;hud();
  say('mila',styleOf('mila')==='game'?'ВЗЯЛА #'+n:styleOf('mila')==='goth'?'Беру. Тьма не ждёт.':styleOf('mila')==='strict'?'Принято в работу':'Беру! ♥',1800);
  ev(`Мила взяла заявку № ${n}`);
  if(n===130){mark('req','№ 130 · Мила взяла',5.4,6.2,64);cbot('Мила подтвердила бронь. Ждём вас завтра в 9:00!',['Приехать за скутером']);}
  render();
}

/* ============ панель роли ============ */
let view='start';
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
    return `<h3>${{pony:'Заявочки',game:'ЗАЯВКИ',strict:'Заявки',goth:'Просьбы смертных'}[st]}</h3>`+G.reqs.map((r)=>`<div class="card"><b>№ ${r.n} · ${esc(r.what)}${r.mine?' (это вы)':''}</b><span class="mut">${r.st}${r.who!=='—'?' · '+r.who:''}</span>${r.st==='новая'&&r.n===130?`<div class="pbs"><button class="pb" type="button" data-req="130">Взять в работу</button></div>`:''}</div>`).join('')+
     `<div class="pbs"><button class="pb pb--ghost" type="button" data-act="call">Звонок: новая бронь</button></div>`;
  }
  if(id==='tony'){
    const lvl=Math.floor(G.xp.tony/100);
    return `<h3>${{pony:'Мои скутеры',game:'ИНВЕНТАРЬ',strict:'Техника в сервисе',goth:'Железные души'}[st]}</h3>`+(st==='game'?`<div class="card"><span class="st">LVL ${lvl} · ${G.xp.tony} XP</span><div class="xp"><i style="width:${G.xp.tony%100}%"></i></div></div>`:'')+
     `<div class="card"><b>Yamaha NMAX № 22 на подъёмнике</b><span class="mut">замена масла${G.tonyOil?' · готово':''}</span><div class="pbs"><button class="pb" type="button" data-act="oil"${G.tonyOil?' disabled':''}>${G.tonyOil?'Готово':'Ремонт готов'}</button></div></div>`;
  }
  if(id==='vera'){
    return `<h3>${{pony:'Денежки за день',game:'ЛУТ ЗА ДЕНЬ',strict:'Касса за день',goth:'Золото дня'}[st]}</h3><div class="card"><b>${fmt(G.cash)} ฿</b><span class="mut">наличные, переводы и терминал — три источника${G.dayClosed?' · день закрыт, сошлось ✓':''}</span><div class="pbs"><button class="pb" type="button" data-act="close"${G.dayClosed?' disabled':''}>${G.dayClosed?'День закрыт':'Закрыть день'}</button></div></div>`;
  }
  if(id==='den'){
    return `<h3>${{pony:'Возвратики',game:'ВОЗВРАТЫ',strict:'Возвраты сегодня',goth:'Возвращения'}[st]}</h3><div class="card"><b>Yamaha NMAX № 21 · сдаёт клиент</b><span class="mut">депозит 3 000 ฿${G.denRet?' · принят':''}</span><div class="pbs"><button class="pb" type="button" data-act="ret"${G.denRet?' disabled':''}>${G.denRet?'Принят':'Принять возврат'}</button></div></div>`;
  }
  return '';
}
function render(){
  let h='',th='start';
  if(view==='start'){
    h=`<h2 class="pt">Демо-офис проката</h2><p>Так работает наш первый клиент: сайт, заявки, деньги и сотрудники на одной живой карте. Сыграйте за любого и посмотрите, что видит каждый.</p>
    <div class="picks"><button type="button" data-view="client"><b>За клиента</b><span>Напишите в чат, забронируйте скутер и заберите его. Ваша заявка появится в игре.</span></button>
    <button type="button" data-view="emp:mila"><b>За сотрудника</b><span>У каждого свой портал: пони, квесты, строгие поручения или готика.</span></button>
    <button type="button" data-view="owner"><b>За владельца</b><span>Весь бизнес на одном экране. Поставьте задачу и посмотрите, как её получат.</span></button></div>
    <p class="mut">Или нажмите на любого человека в офисе.</p><button class="pb" type="button" data-bot>Хочу так же — к консультанту</button>`;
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
    <h3>Заявки по статусам</h3><div class="stt">${[['новые',G.newReq],['в работе',G.work],['бронь',3],['подтверждены',2],['в аренде',G.fleet-G.free],['завершены',6],['потеряны',0]].map(([k,v])=>`<span><b>${v}</b>${k}</span>`).join('')}</div>
    <h3>Тревоги</h3>${G.alerts.length?G.alerts.map((a)=>`<div class="card"><b>${a.t}</b><span class="mut">${a.s}</span><div class="pbs"><button class="pb" type="button" data-assign="${a.to}"${activeTask(a.to)?' disabled':''}>Поручить ${STAFF[a.to].dat}</button></div></div>`).join(''):'<p class="mut">Тревог нет — всё под контролем.</p>'}
    <h3>Поставить задачу</h3><div class="card"><select class="sel" id="who" aria-label="Кому">${['tony','vera','mila','den'].map((k)=>`<option value="${k}">${STAFF[k].name} · ${TASK[k].plain} · до ${TASK[k].due}</option>`).join('')}</select><div class="pbs"><button class="pb" type="button" id="sendTask">Отправить задачу</button></div></div>
    ${t?`<h3 id="cmp">Одна задача — как её видят</h3><div class="split"><div style="background:#1C2130;border:1.5px solid #2B3245"><small>Вы отправили</small>Задача № ${t.n} · ${STAFF[t.to].name} · ${TASK[t.to].plain} · срок ${TASK[t.to].due}</div>${miniCard(t)}</div>`:''}
    <h3>Задачи</h3>${G.tasks.length?G.tasks.slice().reverse().map((x)=>`<div class="card"><b>№ ${x.n} · ${STAFF[x.to].name} · ${TASK[x.to].plain}</b><span class="mut">${x.st==='sent'?'отправлена '+x.at:x.st==='work'?'в работе':'выполнена '+x.end}</span></div>`).join(''):'<p class="mut">Задач пока нет.</p>'}
    <h3>Команда сейчас</h3>${['mila','tony','vera','den'].map((k)=>`<div class="card"><b>${STAFF[k].name} · ${STAFF[k].role}</b><span class="mut">${where(k)} · стиль «${STYLE_NAME[styleOf(k)]}»</span></div>`).join('')}`;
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
  if(k==='tony')return c.y>8?'на парковке':'в сервисе';
  if(k==='mila')return c.y<4.6?'за столом':'у стойки';
  if(k==='den')return 'у будки на парковке';
  return 'за столом';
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
  if(b.dataset.act==='oil'){G.tonyOil=true;G.free++;G.xp.tony+=20;hud();say('tony',styleOf('tony')==='game'?'NMAX #22 ГОТОВ +20 XP':'NMAX № 22 готов',1600);ev('NMAX № 22 после ремонта: снова свободен');render();return;}
  if(b.dataset.act==='close'){G.dayClosed=true;hud();say('vera',styleOf('vera')==='strict'?'Касса сверена. Расхождений нет.':'Сошлось ✓',1800);ev(`День закрыт: ${fmt(G.cash)} ฿, касса сошлась`);render();return;}
  if(b.dataset.act==='ret'){G.denRet=true;G.free++;hud();say('den',styleOf('den')==='goth'?'Возвращён во тьму парковки.':'Возврат принят ✓',1800);ev('Возврат NMAX № 21 принят, депозит 3 000 ฿ отдан');render();return;}
});
document.addEventListener('click',(e)=>{
  const v=e.target.closest('[data-view]');if(v){setView(v.getAttribute('data-view'));return;}
  const w=e.target.closest('[data-who]');if(w){const id=w.getAttribute('data-who');setView(id==='boss'?'owner':id==='you'?'client':'emp:'+id);return;}
  const a=e.target.closest('[data-alert]');if(a){setView('owner');return;}
});

/* ============ запуск игры ============ */
buildWorld();makeChars();makeVehicles();
places.forEach((p)=>{const d=document.createElement('div');d.className='lab lab--place';d.textContent=p[0];$('#labs').appendChild(d);p.push(d);});
hud();render();
ev('Бот ночью ответил клиенту и забронировал скутер');ev('Мила взяла заявку № 128');
new ResizeObserver(fitStage).observe($('#stage'));
{const st=$('#stage');let drag=null;
 st.addEventListener('pointerdown',(e)=>{if(e.pointerType!=='mouse'||e.target.closest('.lab,.chg,.al'))return;drag={x:e.clientX,y:e.clientY,l:st.scrollLeft,t:st.scrollTop};st.style.cursor='grabbing';});
 addEventListener('pointermove',(e)=>{if(!drag)return;st.scrollLeft=drag.l-(e.clientX-drag.x);st.scrollTop=drag.t-(e.clientY-drag.y);});
 addEventListener('pointerup',()=>{drag=null;st.style.cursor='';});}
let last=performance.now(),acc=0;
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  step(dt);place();
  acc+=dt;if(acc>=1.5){acc=0;G.min++;const k=$('#clk');if(k)k.textContent=clock();}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
/* 6. Игра: в офисе всё время идёт жизнь.
   У каждого свои дела: стойка, парковка, подъёмник, кофе, курилка.
   Сцена следит, чтобы трое всё время что-то делали; задачи
   владельца и путь клиента важнее — они забирают персонажа себе. */
{
  const H='H';
  const ACT={
    mila:[
      [['w',[[8.9,3.0]]],['s','Кофе — и снова к заявкам',2600],['w',[H]]],
      [['w',[[5.4,5.5]]],['s','Выдача: договор и ключи',2400],['w',[H]]],
      [['w',[[7.4,7.7],[6.6,9.3],[6.6,11.0]]],['s','Проверяю скутер к выдаче',2200],['w',[[6.6,9.3],[7.4,7.7],H]]]
    ],
    vera:[
      [['w',[[9.2,3.0]]],['s','Капучино без сахара',2400],['w',[H]]],
      [['w',[[5.4,4.6],[4.6,3.9]]],['s','Алекс, отчёт за день',2000],['b','boss','Спасибо, Вера',1600],['w',[[5.4,4.6],H]]],
      [['w',[[6.0,5.6]]],['s','Сверила чеки стойки',2200],['w',[H]]]
    ],
    tony:[
      [['w',[[12.8,7.4],[11.2,8.3],[10.3,8.45]]],['s','Перекур',3400],['w',[[11.2,8.3],[12.8,7.4],H]]],
      [['w',[[13.1,4.5]]],['s','Меняю масло на NMAX',2800],['w',[H]]],
      [['w',[[12.8,8.3],[11.0,9.3],[11.0,11.0]]],['s','Осмотр после возврата ✓',2400],['w',[[11.0,9.3],[12.8,8.3],H]]],
      [['w',[[12.0,6.8],[10.6,6.9],[9.4,3.05]]],['s','Двойной эспрессо',2200],['w',[[10.6,6.9],[12.0,6.8],H]]]
    ],
    den:[
      [['w',[[15.2,10.3],[11.5,9.3],[9.6,8.45]]],['s','Перекур',3400],['w',[[11.5,9.3],[15.2,10.3],H]]],
      [['w',[[13.5,12.45],[11.5,12.0],[11.5,13.0]]],['s','Проверяю возвраты',2200],['w',[H]]],
      [['w',[[15.2,10.3],[7.0,9.3],[5.8,7.3]]],['s','Возврат: ключи на стойку',2000],['w',[[7.0,9.3],[15.2,10.3],H]]]
    ],
    boss:[
      [['w',[[5.4,4.6],[8.6,3.0]]],['s','Кофе и цифры дня',2400],['w',[[5.4,4.6],H]]],
      [['w',[[5.4,4.6],[10.6,6.9],[12.4,5.8]]],['s','Тони, как NMAX?',2000],['b','tony','Сегодня будет готов',1800],['w',[[10.6,6.9],[5.4,4.6],H]]],
      [['w',[[5.4,4.6],[8.4,7.7],[9.0,8.45]]],['s','Пять минут — и звонок банку',2800],['w',[[8.4,7.7],[5.4,4.6],H]]],
      [['w',[[5.4,4.6],[9.0,6.6]]],['s','Вера, как касса?',1800],['b','vera','Сходится ✓',1600],['w',[[5.4,4.6],H]]]
    ]
  };
  const CREW=Object.keys(ACT);
  async function routine(id){
    const tok={};C[id].rt=tok;
    const list=ACT[id],r=list[Math.floor(Math.random()*list.length)];
    for(const st of r){
      if(C[id].rt!==tok)return;
      if(st[0]==='w')await walk(id,st[1].map((p)=>p===H?STAFF[id].home:p));
      else if(st[0]==='s')await say(id,st[1],st[2]);
      else if(st[0]==='b'){const o=C[st[1]];if(!o.busy&&!o.rt&&!o.hidden)await say(st[1],st[2],st[3]);}
    }
    if(C[id].rt===tok){C[id].rt=null;C[id].cool=performance.now()+800+Math.random()*2200;}
  }
  setInterval(()=>{
    const now=performance.now();
    const busyNow=CREW.filter((id)=>C[id].rt||C[id].path.length).length;
    if(busyNow>=3)return;
    const free=CREW.filter((id)=>{const c=C[id];return !c.hidden&&!c.busy&&!c.rt&&!c.path.length&&!activeTask(id)&&(!c.cool||now>c.cool);});
    if(free.length)routine(free[Math.floor(Math.random()*free.length)]);
  },600);
  autoplay($('#game'),()=>{},6000,null,$('#game').querySelector('.gm'));
}
}
