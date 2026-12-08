// Сайт marketgame.biz: блоки, которые играют сами, и консультант.
// Игра (демо-офис) — в game.js, она берёт общие помощники из window.MG.
{
const $=(s)=>document.querySelector(s);
const esc=(t)=>String(t).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=(n)=>n.toLocaleString('ru-RU').replace(/ /g,' ');
const wait=(ms)=>new Promise((r)=>setTimeout(r,reduce?Math.min(ms,250):ms));

/* ============ схема бизнеса на первом экране ============ */
const scheme=$('#scheme');
const MODE={now:[22,'офисных сотрудников нужно найти и удержать'],ai:[6,'сильных людей — по одному на процесс. Остальное делает ИИ']};
function setMode(m){scheme.dataset.mode=m;scheme.querySelectorAll('.seg2 button').forEach((b)=>b.setAttribute('aria-pressed',b.dataset.mode===m?'true':'false'));$('#cnt').textContent=MODE[m][0];$('#cntT').textContent=MODE[m][1];}
scheme.querySelectorAll('.seg2 button').forEach((b)=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
scheme.querySelectorAll('.dept').forEach((d)=>d.addEventListener('click',()=>{
  const el=document.getElementById('p-'+d.dataset.go);if(!el)return;
  el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
  el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),2200);
}));

/* ============ консультант Market Game ============
   Если на сервере есть ключ Claude API, разговор ведёт ИИ (/api/chat):
   он задаёт вопросы, рисует схему бизнеса и сам отправляет заявку после
   «да». Если ИИ недоступен — короткий сценарий с формой (/api/lead). */
const usd=(n)=>'$'+n.toLocaleString('en-US');
const PROC=[{k:'Продажи',key:'sales',price:600,sub:90},{k:'Маркетинг',key:'marketing',price:900,sub:150},{k:'Производство',key:'ops',price:1200,sub:120},{k:'Финансы',key:'finance',price:1500,sub:180},{k:'Логистика',key:'logistics',price:900,sub:90},{k:'Персонал',key:'hr',price:600,sub:60}];
const NAME=Object.fromEntries(PROC.map((p)=>[p.key,p.k]));
const KEYOF=Object.fromEntries(PROC.map((p)=>[p.k,p.key]));
const PITCH={
 'Продажи':'ИИ-менеджер выучит ваш скрипт за один день, а вам нужен один сильный продавец вместо отдела',
 'Маркетинг':'контент-завод, ИИ-SMM и ИИ-таргетолог работают по брифу одного маркетолога',
 'Финансы':'расходы и оплаты из рабочих чатов раскладываются сами, касса сходится каждый день',
 'Производство':'заявки, расписание и документы по фото — без отдельного диспетчера и кладовщика',
 'Логистика':'маршруты и статусы клиентам — без отдельного диспетчера',
 'Персонал':'ИИ-рекрутер отбирает кандидатов, помощник вводит новичков в работу'
};
const MAPN=[['Маркетинг','Маркетинг'],['Продажи','Продажи'],['Производство','Производство'],['Финансы','Финансы'],['Логистика','Логистика'],['Персонал','Персонал']];
const IND=['Прокат','Автосервис или мойка','Туры и трансферы','Салон или клиника','Недвижимость','Производство','Другое'];
const SIZE=['1–5','6–15','16–50','Больше 50'];
const FAQ={
 'Сколько стоит?':'Платите за каждый процесс: запуск разово и подписку в месяц. Продажи — от $600 за запуск и $90 в месяц. Точную цену называем после аудита.',
 'Заменит ли ИИ сотрудников?':'ИИ забирает рутину и объём. Вам нужен один сильный человек на процесс: он ставит задачи ИИ и проверяет результат. Те, кто работает руками, остаются.',
 'Как быстро ИИ выучит наш скрипт?':'За один день: загружаем скрипт, прайс и ответы на частые вопросы, проверяем на тестовых диалогах и запускаем.'
};
const B={industry:'',size:'',procs:[],pains:[],st:null,done:false,name:'',via:'',contact:''};
const log=$('#log'),bchips=$('#bchips'),bot=$('#bot'),launch=$('#launch');
let bstep='',started=false,sel=[],opener=null,q=Promise.resolve();
let mode='',chatId=null,aiBusy=false,ctx='',leadSent=false;
const utm={};
/* Учёт для портала: случайный номер браузера, без IP и куки */
let vid='';
try{vid=localStorage.getItem('mg_vid')||'';if(!vid){vid=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('mg_vid',vid);}}catch{vid=Math.random().toString(36).slice(2)+Date.now().toString(36);}
const track=(kind)=>{fetch('/api/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind,vid})}).catch(()=>{});};
track('visit');
/* Ответы владельца, если он взял разговор на себя */
let ownerAfter=0,ownerNoted=false;
async function pollOwner(){
  if(!chatId||bot.hidden)return;
  try{
    const r=await fetch(`/api/chat/${encodeURIComponent(chatId)}?after=${ownerAfter}`);if(!r.ok)return;
    const d=await r.json();
    for(const m of d.messages){addMsg('owner','<b>Менеджер Market Game</b>\n'+esc(m.text));ownerAfter=m.i+1;}
  }catch{}
}
setInterval(pollOwner,4000);
try{new URLSearchParams(location.search).forEach((v,k)=>{if(/^utm_|^ref$/.test(k))utm[k]=v.slice(0,80);});}catch{}

function addMsg(who,html){const d=document.createElement('div');d.className='msg msg--'+who;d.innerHTML=html;log.appendChild(d);log.scrollTop=log.scrollHeight;return d;}
function typing(){const t=document.createElement('div');t.className='msg msg--bot msg--typing';t.textContent='печатает…';log.appendChild(t);log.scrollTop=log.scrollHeight;return t;}
function bsay(html,after){
  q=q.then(()=>new Promise((res)=>{const t=typing();
    setTimeout(()=>{t.remove();const d=addMsg('bot',html);if(after)after(d);res();},reduce?150:550);}));
  return q;
}
function setChips(list,multi){sel=[];bchips.innerHTML=list.map((c)=>`<button type="button" class="bchip" data-v="${esc(c)}"${multi?' aria-pressed="false"':''}>${esc(c)}</button>`).join('')+(multi?'<button type="button" class="bchip bchip--go" data-go disabled>Готово</button>':'');}
function me(text){addMsg('me',esc(text));bchips.innerHTML='';}

function drawMap(){
  $('#mapT').innerHTML='Схема вашего бизнеса'+(B.industry?` <span>· ${esc(B.industry)}${B.size?', '+esc(B.size)+(/\d$/.test(B.size)?' сотр.':''):''}</span>`:'');
  $('#city').innerHTML=MAPN.map(([k,short])=>{
    let s;
    if(B.st){const v=B.st[KEYOF[k]];s=!v?'off':v==='pain'?'red':v==='ok'?'ok':'on';}
    else{const show=B.procs.includes(k);s=!show?'off':!B.done?'on':B.pains.includes(k)?'red':'ok';}
    return `<div class="bld" data-s="${s}"><svg viewBox="0 0 44 40" aria-hidden="true"><path d="M5 38V16L22 5l17 11v22ZM16 38V27h12v11"/></svg>${short}${s==='red'?' !':''}</div>`;
  }).join('');
  const red=B.st?Object.values(B.st).includes('pain'):B.done;
  $('#mapHint').textContent=red?'Красное — здесь труднее всего. С этого и начнём.':'Блоки появятся по ходу разговора.';
}

/* ---------- ИИ ---------- */
function applyMap(map){
  if(!map||!map.processes)return;
  B.industry=map.industry||B.industry;B.size=map.size||B.size;
  B.st=Object.fromEntries(Object.entries(map.processes).map(([k,v])=>[k,v.status]));
  drawMap();
}
async function aiSend(text){
  if(aiBusy)return;
  aiBusy=true;bchips.innerHTML='';
  const t=typing();
  try{
    const res=await fetch('/api/chat',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({chatId,text,page:location.pathname,utm,context:ctx})});
    const data=await res.json().catch(()=>({}));
    t.remove();
    if(res.status===429&&data.error==='chat_too_long'){addMsg('bot',esc(data.message));mode='script';contactForm();return;}
    if(!res.ok)throw new Error(data.error||String(res.status));
    chatId=data.chatId;
    if(data.human){
      if(!ownerNoted){ownerNoted=true;addMsg('bot','Сообщение у менеджера Market Game — он ответит здесь же.');}
      return;
    }
    addMsg('bot',esc(data.reply));
    applyMap(data.map);
    if(data.leadId)leadSent=true;
    setChips(data.options||[]);
  }catch(err){
    t.remove();
    toScript();
  }finally{aiBusy=false;}
}
function toScript(){
  mode='script';
  bsay('Связь с ИИ прервалась. Давайте я соберу схему по короткому сценарию — это тоже займёт пару минут.').then(()=>{
    if(B.industry)STEPS.procs();else STEPS.industry();
  });
}

/* ---------- сценарий ---------- */
const STEPS={
 hello:()=>bsay('Здравствуйте! Я консультант Market Game.\nЗа пару минут соберу схему вашего бизнеса: какие процессы можно отдать ИИ и где вам хватит одного сильного человека вместо отдела.').then(()=>{bstep='hello';setChips(['Соберём схему','Сначала вопрос']);}),
 industry:()=>bsay('Чем занимается ваш бизнес?').then(()=>{bstep='industry';setChips(IND);}),
 size:()=>bsay('Сколько у вас сотрудников?').then(()=>{bstep='size';setChips(SIZE);}),
 procs:()=>bsay('Какие процессы есть в вашем бизнесе? Можно выбрать несколько.').then(()=>{bstep='procs';setChips(MAPN.map((m)=>m[0]),true);}),
 pains:()=>bsay('Где сейчас труднее всего — с людьми или с результатом? Можно выбрать несколько.').then(()=>{bstep='pains';setChips(B.procs.slice(),true);})
};
function rec(){
  const red=PROC.filter((p)=>B.pains.includes(p.k));
  const pool=red.length?red:PROC.filter((p)=>B.procs.includes(p.k));
  return {first:pool[0]||PROC[0],rest:pool.slice(1).map((p)=>p.k)};
}
function result(){
  B.done=true;B.st=null;drawMap();
  const r=rec();
  bsay(`Схема готова. Красные зоны: ${B.pains.length?B.pains.join(', '):'нет'}.`);
  bsay(`Начать стоит с процесса «${r.first.k}»: ${PITCH[r.first.k]}.`+(r.rest.length?` Дальше — ${r.rest.join(', ')}.`:'')+`\nОриентир: ${usd(r.first.price)} за запуск и ${usd(r.first.sub)} в месяц. Точную цену назовём после аудита.`);
  bsay('План: разговор на 30 минут, бесплатно → аудит → макет → запуск первого процесса.\nОставите контакт? Пришлю схему и план.').then(()=>{bstep='result';setChips(['Оставить контакт','Задать вопрос']);});
}
function contactForm(){
  bsay('Как вас зовут и где удобнее связаться?',(d)=>{
    const shown=Date.now();
    const f=document.createElement('form');f.className='cf';
    f.innerHTML='<input id="cfName" placeholder="Имя" autocomplete="name" aria-label="Имя"><select id="cfVia" aria-label="Где связаться"><option>Telegram</option><option>WhatsApp</option><option>Email</option><option>Телефон</option></select><input id="cfContact" placeholder="@ник, номер или почта" aria-label="Контакт"><input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px"><p class="cf__err" id="cfErr" hidden>Заполните имя и контакт.</p><button class="btn" type="submit">Отправить</button>';
    d.appendChild(f);log.scrollTop=log.scrollHeight;
    f.addEventListener('submit',async(e)=>{
      e.preventDefault();
      const n=$('#cfName').value.trim(),c=$('#cfContact').value.trim(),err=$('#cfErr');
      if(!n||!c){err.textContent='Заполните имя и контакт.';err.hidden=false;return;}
      const btn=f.querySelector('button');btn.disabled=true;btn.textContent='Отправляю…';
      B.name=n;B.via=$('#cfVia').value;B.contact=c;
      const procs=(B.pains.length?B.pains:B.procs).map((k)=>KEYOF[k]).filter(Boolean);
      const comment=[B.industry&&('Бизнес: '+B.industry),B.size&&('Сотрудников: '+B.size),B.pains.length&&('Красные зоны: '+B.pains.join(', '))].filter(Boolean).join('. ');
      let ok=false;
      try{
        const res=await fetch('/api/lead',{method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify({name:n,via:B.via,contact:c,processes:procs,comment,chatId,elapsed:Date.now()-shown,website:f.elements.website.value})});
        ok=res.ok;
      }catch{}
      if(!ok){btn.disabled=false;btn.textContent='Отправить';err.textContent='Не получилось отправить. Попробуйте ещё раз или напишите на contact@marketgame.biz';err.hidden=false;return;}
      f.remove();me(`${n} · ${B.via}: ${c}`);leadSent=true;
      bsay(`Спасибо, ${esc(n)}! Заявка у команды Market Game — напишем вам в ${esc(B.via)} в рабочее время.`).then(()=>{bstep='done';setChips([]);});
    });
    setTimeout(()=>$('#cfName').focus(),50);
  });
}
function faqChips(last){setChips(Object.keys(FAQ).concat([last]));}
function answer(v){
  if(mode==='ai'){me(v);aiSend(v);return;}
  if(bstep==='hello'){me(v);if(v==='Соберём схему')STEPS.industry();else bsay('Спрашивайте. Например:').then(()=>{bstep='faq';faqChips('Соберём схему');});return;}
  if(bstep==='faq'||bstep==='faq2'){me(v);if(v==='Соберём схему'){STEPS.industry();return;}if(v==='Оставить контакт'){contactForm();return;}const back=bstep;
    bsay(FAQ[v]||'Подробно ответит команда: оставьте контакт, и вам напишут.').then(()=>{bstep=back;faqChips(back==='faq'?'Соберём схему':'Оставить контакт');});return;}
  if(bstep==='industry'){B.industry=v;me(v);drawMap();STEPS.size();return;}
  if(bstep==='size'){B.size=v;me(v);drawMap();STEPS.procs();return;}
  if(bstep==='result'){me(v);if(v==='Оставить контакт')contactForm();else bsay('Спрашивайте. Например:').then(()=>{bstep='faq2';faqChips('Оставить контакт');});return;}
}
bchips.addEventListener('click',(e)=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-go')){const list=sel.slice();me(list.join(', '));if(bstep==='procs'){B.procs=list;drawMap();STEPS.pains();}else if(bstep==='pains'){B.pains=list;result();}return;}
  const v=b.getAttribute('data-v');
  if(b.hasAttribute('aria-pressed')){const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on?'true':'false');sel=on?sel.concat([v]):sel.filter((x)=>x!==v);bchips.querySelector('[data-go]').disabled=!sel.length;return;}
  answer(v);
});
$('#send').addEventListener('submit',(e)=>{
  e.preventDefault();const inp=$('#sendIn'),v=inp.value.trim();if(!v)return;
  if(mode==='ai'){if(aiBusy)return;inp.value='';me(v);aiSend(v);return;}
  inp.value='';
  if(['industry','size'].includes(bstep)){answer(v);return;}
  if(bstep==='procs'||bstep==='pains'){sel=sel.concat([v]);const b=document.createElement('button');b.type='button';b.className='bchip';b.setAttribute('data-v',v);b.setAttribute('aria-pressed','true');b.textContent=v;bchips.insertBefore(b,bchips.querySelector('[data-go]'));bchips.querySelector('[data-go]').disabled=false;return;}
  me(v);const keep=bchips.innerHTML;bchips.innerHTML='';
  bsay('Подробно на этот вопрос ответит команда. Соберём схему или оставите контакт?').then(()=>{bchips.innerHTML=keep||'';if(!keep)setChips(['Соберём схему','Оставить контакт']);bstep=bstep||'faq';});
});
let cfg=null;
async function loadConfig(){
  if(cfg)return cfg;
  try{const r=await fetch('/api/config');cfg=r.ok?await r.json():{ai:false};}catch{cfg={ai:false};}
  return cfg;
}
const CTX_NAME={map:'схема бизнеса',sales:'ИИ-менеджер по продажам',marketing:'контент-завод',prices:'цены',game:'игра'};
async function openBot(how){
  opener=document.activeElement;bot.hidden=false;launch.hidden=true;document.body.style.overflow='hidden';
  setTimeout(()=>$('#sendIn').focus(),60);
  if(started)return;
  started=true;drawMap();track('open');
  const sec=opener&&opener.closest?opener.closest('section[id]'):null;
  ctx=CTX_NAME[how]||(sec&&CTX_NAME[sec.id])||'';
  const c=await loadConfig();
  const sub=document.querySelector('.bot__head span');
  if(sub)sub.textContent=c.ai?'ИИ · отвечает сразу':'отвечает сразу';
  if(c.ai){
    mode='ai';
    bsay('Здравствуйте! Я консультант Market Game, я — ИИ.\nРасскажите, чем занимается ваш бизнес и сколько в нём людей — соберу схему и покажу, что можно отдать ИИ уже сейчас.').then(()=>setChips(['Прокат','Автосервис','Салон или клиника','Сколько стоит?']));
  }else{
    mode='script';
    if(how==='map'){bsay('Здравствуйте! Я консультант Market Game. Соберём схему вашего бизнеса: четыре вопроса.');STEPS.industry();}
    else STEPS.hello();
  }
}
function closeBot(){bot.hidden=true;launch.hidden=gameSeen;document.body.style.overflow='';if(opener&&opener.focus)opener.focus();}
document.addEventListener('click',(e)=>{
  const o=e.target.closest('[data-bot]');if(o){openBot(o.getAttribute('data-bot'));return;}
  if(e.target.closest('[data-close]'))closeBot();
});
document.addEventListener('keydown',(e)=>{if(e.key==='Escape'&&!bot.hidden)closeBot();});

/* ============ блоки, которые играют сами ============
   Блок играет, пока он на экране и его не трогают; на наведение мыши
   встаёт на паузу. Первый клик или нажатие клавиши внутри — и дальше
   блоком управляет посетитель. «Уменьшить движение» в системе — блоки
   сами не играют. */
function autoplay(el,step,ms,bar,hoverEl){
  const st={vis:false,hover:false,off:false};
  const badge=el.querySelector('[data-play]');
  if(reduce){st.off=true;if(badge)badge.querySelector('span').textContent='Нажмите и попробуйте';if(bar)bar.classList.add('off');return st;}
  if(bar)bar.style.setProperty('--ms',ms+'ms');
  const kick=()=>{if(!bar)return;bar.classList.remove('run');void bar.offsetWidth;bar.classList.add('run');};
  let t=setInterval(()=>{if(!st.off&&st.vis&&!st.hover){step();kick();}},ms);
  new IntersectionObserver(([e])=>{st.vis=e.isIntersecting;if(st.vis)kick();},{threshold:.35}).observe(el);
  const hv=hoverEl||el;
  hv.addEventListener('pointerenter',(e)=>{if(e.pointerType==='mouse')st.hover=true;});
  hv.addEventListener('pointerleave',()=>{st.hover=false;});
  st.stop=()=>{if(st.off)return;st.off=true;clearInterval(t);if(bar)bar.classList.add('off');
    if(badge){badge.classList.add('play--you');badge.querySelector('span').textContent='Вы управляете';}};
  el.addEventListener('pointerdown',st.stop,true);
  el.addEventListener('keydown',(e)=>{if(e.key==='Enter'||e.key===' ')st.stop();},true);
  return st;
}

/* 1. Схема бизнеса: «Сейчас» ↔ «С Market Game» */
autoplay(scheme,()=>setMode(scheme.dataset.mode==='now'?'ai':'now'),3400,scheme.querySelector('[data-bar]'));

/* 2. Процессы: подсветка идёт по строкам, клик выбирает строку */
{
  const box=$('#processes'),rows=[...box.querySelectorAll('.proc')];let k=-1;
  const show=(i)=>{rows.forEach((r,j)=>r.classList.toggle('on',j===i));k=i;};
  rows.forEach((r,i)=>r.addEventListener('click',()=>show(i)));
  autoplay(box,()=>show((k+1)%rows.length),3200,null,box.querySelector('.procs'));
}

/* 3. ИИ-менеджер: диалоги играются сами, вопрос можно задать самому */
{
  const SC=[
   {h:'WhatsApp · 23:40 · автомойка и детейлинг',m:[['c','Сколько стоит детейлинг для кроссовера?'],['a','Добрый вечер! Комплекс для кроссовера — 4 500 ฿, займёт 5 часов. Сейчас акция: керамика салона в подарок. Удобно завтра в 10:00 или в 14:00?'],['c','Давайте в 14'],['a','Записал на завтра, 14:00. Пришлю напоминание за час. Как к вам обращаться?']],f:'Сделка передана продавцу: клиент записан, акция применена.',
    ask:{'А скидка есть?':'Скидку на комплекс не даём, но керамика салона сейчас в подарок — это 1 200 ฿ выгоды. Записать вас?','Можно сегодня?':'Сегодня всё занято, ближайшее — завтра в 10:00. Поставить вас?','Сколько по времени?':'Около 5 часов. Можно оставить машину утром и забрать вечером — пришлю фото готовой.'}},
   {h:'Telegram · 07:15 · прокат скутеров',m:[['c','Нужен скутер на неделю, доставка в Карон'],['a','Доброе утро! Honda Click — 1 500 ฿ за неделю, доставка в Карон бесплатно. Привезти сегодня к 12:00?'],['c','Да, к 12'],['a','Готово: сегодня в 12:00, Карон. Курьер напишет за 15 минут. Нужен второй шлем?']],f:'Сделка передана продавцу: бронь, доставка и допродажа шлема.',
    ask:{'А скидка есть?':'При аренде от двух недель — минус 10%. Оформить сразу на две?','Нужен депозит?':'Депозит 3 000 ฿ или паспорт — вернём, когда сдадите скутер.','Есть побольше?':'Есть Yamaha NMAX — 2 100 ฿ за неделю, тоже с доставкой. Поменять?'}},
   {h:'WhatsApp · 21:05 · салон красоты',m:[['c','Можно на маникюр в субботу?'],['a','Добрый вечер! В субботу свободно 11:00 и 15:30, мастер Анна. Маникюр с покрытием — 900 ฿. Какое время удобнее?'],['c','15:30'],['a','Записала вас на субботу, 15:30, к Анне. Напомню в пятницу вечером. Как вас зовут?']],f:'Запись в календаре мастера, клиент получит напоминание.',
    ask:{'А скидка есть?':'На первое посещение — минус 15%. Ваша цена — 765 ฿.','Сколько длится?':'Около полутора часов вместе с покрытием.','А педикюр?':'Можно сразу после маникюра, в 17:00 — 1 200 ฿. Добавить?'}}
  ];
  const box=$('#chat'),logEl=$('#chatLog'),f=$('#chatF'),ask=$('#chatAsk');
  let cur=0,run=0,busy=false;
  const bub=(w,t)=>{const p=document.createElement('p');p.className='b b--'+w;p.textContent=t;logEl.appendChild(p);return p;};
  const sleep=(ms)=>new Promise((r)=>setTimeout(r,ms));
  function chips(){const sc=SC[cur];ask.innerHTML=Object.keys(sc.ask).map((q)=>`<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');}
  async function play(i,instant){
    const my=++run;cur=i;const sc=SC[i];
    $('#chatH').textContent='Пример диалога · '+sc.h;logEl.innerHTML='';f.hidden=true;chips();
    for(const [w,t] of sc.m){
      if(!instant){const ty=w==='a'?bub('t','ИИ-менеджер печатает…'):null;await sleep(w==='a'?900:700);if(my!==run)return;if(ty)ty.remove();}
      bub(w,t);
    }
    if(!instant){await sleep(500);if(my!==run)return;}
    f.textContent=sc.f;f.hidden=false;
  }
  play(0,reduce);
  const ap=autoplay(box,()=>{if(!busy)play((cur+1)%SC.length,false);},9000);
  ask.addEventListener('click',async(e)=>{
    const b=e.target.closest('button');if(!b||busy)return;
    const q=b.dataset.q,sc=SC[cur];
    if(f.hidden){run++;await play(cur,true);}
    busy=true;b.remove();bub('c',q);const ty=bub('t','ИИ-менеджер печатает…');await sleep(reduce?100:900);ty.remove();bub('a',sc.ask[q]);busy=false;
    if(!ask.children.length)ask.innerHTML='<span class="mut" style="font-size:13px;color:#6B6559">В рабочей версии ИИ отвечает на любой вопрос — по вашему скрипту и прайсу.</span>';
  });
}

/* 4. Контент-завод: бриф проходит по цепочке */
{
  const BR={
   'Акция на детейлинг':['Акция: детейлинг минус 20% до конца месяца. Для владельцев кроссоверов в городе.','План на неделю: 5 постов, 2 ролика, 3 объявления. Каналы: Instagram, Telegram и карты.','Пост: «Ваш кроссовер заслужил выходной. Детейлинг за 5 часов — и минус 20% до конца месяца».','Публикации в понедельник, среду и пятницу в 18:00. В комментариях отвечает про цену и время и записывает.','Три варианта объявлений. Бюджет уходит к тому, что приносит больше заявок.','В Telegram владельцу: сколько заявок и почём — по каждому каналу.'],
   'Новая услуга':['Запускаем химчистку салона. Для семей с детьми и владельцев такси.','План: знакомство с услугой, фото до и после, отзывы. 4 поста, ролик, 2 объявления.','Ролик: «Сок, песок и собака — через 3 часа салон как новый».','Публикует до и после, на вопрос «сколько стоит» отвечает и записывает прямо в чате.','Объявления на семьи в радиусе 5 км, тест двух предложений.','Отчёт: сколько записей на новую услугу и сколько стоила каждая заявка.'],
   'Ищем мастера':['Ищем мастера-детейлера с опытом от двух лет.','План: пост-вакансия, ролик «один день в студии», объявления на мастеров.','Вакансия: «Сильный мастер? У нас свой график, процент и очередь клиентов».','Публикует в профильных группах, отвечает кандидатам и передаёт их ИИ-рекрутеру.','Объявления на мастеров в городе, отсев по опыту — в первом же чате.','Отчёт: сколько откликов и сколько кандидатов дошло до собеседования.']
  };
  const NAMES=['Бриф маркетолога','ИИ-маркетолог','Контент-завод','ИИ-SMM','ИИ-таргетолог','Отчёт'];
  const box=$('#marketing'),items=[...box.querySelectorAll('#flow li')],keys=Object.keys(BR),bb=$('#mkBriefs');
  let brief=keys[0],i=-1,auto=null;
  bb.innerHTML=keys.map((k)=>`<button type="button" data-b="${esc(k)}" aria-pressed="false">${esc(k)}</button>`).join('');
  function show(n){i=n;items.forEach((li,j)=>{li.classList.toggle('on',j===n);li.classList.toggle('done',j<n);});
    $('#mkStep').textContent=`${NAMES[n]} · пример`;$('#mkText').textContent=BR[brief][n];
    bb.querySelectorAll('button').forEach((b)=>b.setAttribute('aria-pressed',b.dataset.b===brief?'true':'false'));}
  show(0);
  autoplay(box,()=>{if(i>=5){brief=keys[(keys.indexOf(brief)+1)%keys.length];show(0);}else show(i+1);},2300,null,$('#flow'));
  items.forEach((li,j)=>li.addEventListener('click',()=>{clearInterval(auto);show(j);}));
  bb.addEventListener('click',(e)=>{const b=e.target.closest('button');if(!b)return;brief=b.dataset.b;clearInterval(auto);show(0);
    if(!reduce)auto=setInterval(()=>{if(i>=5)clearInterval(auto);else show(i+1);},1400);});
}

/* 5. Цены: набор собирается сам, бонус открывается с третьим процессом */
{
  const box=$('#prices'),cards=[...box.querySelectorAll('.price')];
  const SEQ=[[],['Продажи'],['Продажи','Маркетинг'],['Продажи','Маркетинг','Финансы'],['Продажи','Маркетинг','Финансы']];let k=0;
  function total(){
    const on=cards.filter((c)=>c.getAttribute('aria-pressed')==='true');
    const a=on.reduce((s,c)=>s+ +c.dataset.a,0),m=on.reduce((s,c)=>s+ +c.dataset.m,0);
    $('#tSel').textContent=on.length?on.map((c)=>c.dataset.p).join(' + '):'Выберите процессы';
    $('#tSum').textContent=on.length?`Запуск ${usd(a)} · подписка ${usd(m)} в месяц`:'Запуск и подписка посчитаются сами';
    const left=3-on.length,tb=$('#tBonus');
    tb.textContent=left>0?`Ещё ${left} ${left===1?'процесс':'процесса'} — и бонус-игра бесплатно`:'Бонус открыт: живая карта бизнеса и порталы в стиле каждого — бесплатно';
    tb.classList.toggle('open',left<=0);
  }
  const set=(list)=>{cards.forEach((c)=>c.setAttribute('aria-pressed',list.includes(c.dataset.p)?'true':'false'));total();};
  cards.forEach((c)=>c.addEventListener('click',()=>{c.setAttribute('aria-pressed',c.getAttribute('aria-pressed')==='true'?'false':'true');total();}));
  set(reduce?['Продажи']:[]);
  autoplay(box,()=>{k=(k+1)%SEQ.length;set(SEQ[k]);},2400,null,$('#priceGrid'));
}

/* плавающая кнопка консультанта не нужна, пока видна игра: там своя */
/* плавающая кнопка не нужна, пока видны ролик-город, первый экран или игра: там свои кнопки */
let gameSeen=true;const seen=new Map();
const io=new IntersectionObserver((en)=>{en.forEach((e)=>seen.set(e.target,e.isIntersecting));gameSeen=[...seen.values()].some(Boolean);launch.hidden=gameSeen||!bot.hidden;},{threshold:.25});
io.observe($('#game'));io.observe($('.hero'));if($('#intro')){io.observe($('#intro'));io.observe($('#intro .c3-bar'));}
window.MG={autoplay,openBot,reduce,esc,wait,fmt};
}
