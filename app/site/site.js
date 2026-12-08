// Сайт marketgame.biz: консультант. Вступительный ролик «Живой город» — в city.js.
{
const $=(s)=>document.querySelector(s);
const esc=(t)=>String(t).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============ консультант Market Game ============
   Если на сервере есть ключ Claude API, разговор ведёт ИИ (/api/chat):
   он задаёт вопросы, рисует схему бизнеса и сам отправляет заявку после
   «да». Если ИИ недоступен — короткий сценарий с формой (/api/lead). */
const usd=(n)=>'$'+n.toLocaleString('en-US');
const money=(n)=>{const c=(cfg&&cfg.prices&&cfg.prices.currency)||'USD';return c==='RUB'?n.toLocaleString('ru-RU')+' ₽':(c==='EUR'?'€':'$')+n.toLocaleString('en-US');};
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
const IND=['Услуги','Торговля','Производство','Общепит','Салон или клиника','Стройка и ремонт','Другое'];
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
/* стиль ответа выбирает посетитель; null — ещё не выбирал (консультант отвечает дружелюбно) */
let STYLE=null;
const STYLES={friendly:'Дружелюбно',business:'По-деловому',short:'Коротко',detailed:'Подробно'};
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
      body:JSON.stringify({chatId,text,page:location.pathname,utm,context:ctx,style:STYLE})});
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
 hello:()=>bsay('Здравствуйте! Я консультант Market Game.\nЗа пару минут соберу схему вашего бизнеса: какие процессы можно отдать ИИ и где вам хватит одного сильного человека вместо отдела.').then(()=>{bstep='hello';setChips(FIRST);}),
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
  bsay(`Начать стоит с процесса «${r.first.k}»: ${PITCH[r.first.k]}.`+(r.rest.length?` Дальше — ${r.rest.join(', ')}.`:'')+(cfg&&cfg.prices===null?'\nСтоимость посчитает менеджер на консультации.':`\nОриентир: ${money(r.first.price)} за запуск и ${money(r.first.sub)} в месяц. Точную цену назовём после аудита.`));
  bsay('План: разговор на 30 минут, бесплатно → аудит → макет → запуск первого процесса.\nОставите контакт? Пришлю схему и план.').then(()=>{bstep='result';setChips([ORDER,'Задать вопрос']);});
}
/* ---------- заявка на консультацию: имя, контакт и число сотрудников, затем подтверждение ---------- */
const VIAS=['WhatsApp','Telegram','Телефон'];
const ORDER='Заказать консультацию';
/* быстрые ответы на первое приветствие: заказ, две частые боли и цена */
const FIRST=[ORDER,'Теряем заявки','Не хватает людей','Сколько стоит?'];
const SEED={'Теряем заявки':['Продажи','заявки — это продажи'],'Не хватает людей':['Персонал','люди — это персонал']};
const isMax=(t)=>/(^|[^a-zа-яё0-9_@])(max|макс)([^a-zа-яё0-9_]|$)/i.test(t);
function checkContact(via,c){
  if(isMax(c))return 'С мессенджером MAX мы не работаем. Укажите телефон, WhatsApp или Telegram.';
  const digits=c.replace(/\D/g,'');
  if(via==='Telegram')return /^@?[A-Za-z0-9_]{4,32}$/.test(c.replace(/^https?:\/\/t\.me\//,''))||digits.length>=10?'':'Укажите ник в Telegram (@имя) или номер телефона.';
  return digits.length>=10&&digits.length<=15?'':'Укажите номер полностью, с кодом страны.';
}
function orderForm(){
  if(leadSent){bsay('Заявка на консультацию уже у менеджера: он свяжется с вами в рабочее время.');return;}
  bchips.innerHTML='';
  bsay('Оставьте заявку на консультацию по проекту: менеджер договорится с вами о созвоне. Нужны имя, контакт и сколько людей в бизнесе.',(d)=>{
    const shown=Date.now();
    const f=document.createElement('form');f.className='cf';f.noValidate=true;
    f.innerHTML=`<input id="cfName" placeholder="Имя" autocomplete="name" aria-label="Имя" value="${esc(B.name||'')}">
      <select id="cfVia" aria-label="Как связаться">${VIAS.map((v)=>`<option${B.via===v?' selected':''}>${v}</option>`).join('')}</select>
      <input id="cfContact" placeholder="Номер WhatsApp" autocomplete="tel" aria-label="Контакт" value="${esc(B.contact||'')}">
      <select id="cfSize" aria-label="Сколько сотрудников"><option value="">Сколько сотрудников?</option>${['1–5','6–15','16–50','51–200','Больше 200'].map((v)=>`<option${B.size===v?' selected':''}>${v}</option>`).join('')}</select>
      <input id="cfNote" placeholder="Удобное время или вопрос (необязательно)" aria-label="Комментарий">
      <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
      <p class="cf__err" id="cfErr" hidden></p>
      <button class="btn" type="submit">Далее</button>`;
    d.appendChild(f);log.scrollTop=log.scrollHeight;
    const via=$('#cfVia'),ci=$('#cfContact');
    const hint=()=>{ci.placeholder=via.value==='Telegram'?'@ник или номер':'Номер '+(via.value==='WhatsApp'?'WhatsApp':'телефона');};
    via.addEventListener('change',hint);hint();
    f.addEventListener('submit',(e)=>{
      e.preventDefault();
      const n=$('#cfName').value.trim(),v=via.value,c=ci.value.trim(),size=$('#cfSize').value,note=$('#cfNote').value.trim(),err=$('#cfErr');
      const bad=!n?'Как к вам обращаться?':!c?'Оставьте контакт: телефон, WhatsApp или Telegram.':checkContact(v,c)||(!size?'Сколько людей работает в бизнесе?':'');
      if(bad){err.textContent=bad;err.hidden=false;return;}
      B.name=n;B.via=v;B.contact=c;B.size=size;B.note=note;f.remove();
      confirmOrder(shown,f.elements.website.value);
    });
    setTimeout(()=>$('#cfName').focus(),50);
  });
}
function confirmOrder(shown,trap){
  const lines=[`Имя: ${esc(B.name)}`,`${esc(B.via)}: ${esc(B.contact)}`,`Сотрудников: ${esc(B.size)}`];
  if(B.note)lines.push(`Комментарий: ${esc(B.note)}`);
  if(B.industry)lines.push(`Бизнес: ${esc(B.industry)}`);
  bsay('Передам менеджеру заявку на консультацию:\n'+lines.join('\n')+(chatId?'\nИ приложу наш разговор, чтобы вас не переспрашивали.':'')+'\nВсё верно, отправляю?',(d)=>{
    const row=document.createElement('div');row.className='cf__row';
    row.innerHTML='<button class="btn" type="button" data-ok>Да, отправить</button><button class="btn btn--line" type="button" data-fix>Исправить</button><p class="cf__legal">Отправляя заявку, вы соглашаетесь с <a href="/privacy" target="_blank" rel="noopener">политикой конфиденциальности</a> и даёте <a href="/consent" target="_blank" rel="noopener">согласие на обработку данных</a>.</p>';
    d.appendChild(row);log.scrollTop=log.scrollHeight;
    row.querySelector('[data-fix]').addEventListener('click',()=>{row.remove();me('Исправить');orderForm();});
    const ok=row.querySelector('[data-ok]');
    ok.addEventListener('click',async()=>{
      ok.disabled=true;ok.textContent='Отправляю…';
      const procs=(B.pains.length?B.pains:B.procs).map((k)=>KEYOF[k]).filter(Boolean);
      const comment=['Хочет консультацию по проекту: созвон с менеджером.',B.note,B.industry&&('Бизнес: '+B.industry),B.pains.length&&('Красные зоны: '+B.pains.join(', '))].filter(Boolean).join(' ');
      let res=null,data={};
      try{res=await fetch('/api/lead',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({name:B.name,via:B.via,contact:B.contact,size:B.size,processes:procs,comment,chatId,elapsed:Date.now()-shown,website:trap})});data=await res.json().catch(()=>({}));}catch{}
      if(!res||!res.ok){ok.disabled=false;ok.textContent='Да, отправить';addMsg('bot',esc(data.message||'Не получилось отправить. Попробуйте ещё раз через минуту.'));return;}
      row.remove();me('Да, отправить');leadSent=true;const qb=$('#bot [data-order]');if(qb){qb.disabled=true;qb.lastChild.textContent='Заявка у менеджера ✓';}
      bsay(`Спасибо, ${esc(B.name)}! Заявка у менеджера Market Game: он ${B.via==='Телефон'?'позвонит вам':'напишет вам в '+esc(B.via)} в рабочее время и договорится о созвоне.`).then(()=>{bstep='done';setChips([]);});
    });
  });
}
const contactForm=orderForm;
function faqChips(last){setChips(Object.keys(FAQ).concat([last]));}
function answer(v){
  if(v===ORDER||v==='Оставить контакт'||/^заказать консультацию/i.test(v)){me(v);orderForm();return;}
  if(mode==='ai'){me(v);aiSend(v);return;}
  if(bstep==='hello'){me(v);
    if(SEED[v]){B.seed=SEED[v][0];bsay(`Понял: ${SEED[v][1]}, отмечу их красным. Соберём схему вашего бизнеса — это минута.`);STEPS.industry();return;}
    if(FAQ[v]){bsay(FAQ[v]).then(()=>{bstep='faq';faqChips('Соберём схему');});return;}
    if(v==='Соберём схему')STEPS.industry();else bsay('Спрашивайте. Например:').then(()=>{bstep='faq';faqChips('Соберём схему');});return;}
  if(bstep==='faq'||bstep==='faq2'){me(v);if(v==='Соберём схему'){STEPS.industry();return;}if(v==='Оставить контакт'){contactForm();return;}const back=bstep;
    bsay(FAQ[v]||'Подробно ответит команда: оставьте контакт, и вам напишут.').then(()=>{bstep=back;faqChips(back==='faq'?'Соберём схему':ORDER);});return;}
  if(bstep==='industry'){B.industry=v;me(v);drawMap();STEPS.size();return;}
  if(bstep==='size'){B.size=v;me(v);drawMap();STEPS.procs();return;}
  if(bstep==='result'){me(v);if(v==='Оставить контакт')contactForm();else bsay('Спрашивайте. Например:').then(()=>{bstep='faq2';faqChips(ORDER);});return;}
}
bchips.addEventListener('click',(e)=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-go')){const list=sel.slice();me(list.join(', '));if(bstep==='procs'){B.procs=B.seed&&!list.includes(B.seed)?list.concat([B.seed]):list;drawMap();STEPS.pains();}else if(bstep==='pains'){B.pains=B.seed&&!list.includes(B.seed)?list.concat([B.seed]):list;result();}return;}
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
  bsay('Подробно на этот вопрос ответит команда. Соберём схему или оставите контакт?').then(()=>{bchips.innerHTML=keep||'';if(!keep)setChips([ORDER,'Соберём схему']);bstep=bstep||'faq';});
});
let cfg=null;
function drawStyles(){
  const box=$('#bstyle');if(!box)return;
  const names=(cfg&&cfg.styles)||STYLES;
  box.innerHTML='<span>Как отвечать:</span>'+Object.entries(names).map(([k,v])=>`<button type="button" data-style="${k}" aria-pressed="${(STYLE||'friendly')===k}">${esc(v)}</button>`).join('');
  box.hidden=mode!=='ai';
}
function pickStyle(k){
  const names=(cfg&&cfg.styles)||STYLES;
  if(!names[k]||(STYLE||'friendly')===k&&STYLE)return;
  STYLE=k;drawStyles();
  addMsg('note','Стиль ответа: '+esc(names[k]));
  if(chatId)fetch('/api/style',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chatId,style:k})}).catch(()=>{});
}
async function loadConfig(){
  if(cfg)return cfg;
  try{const r=await fetch('/api/config');cfg=r.ok?await r.json():{ai:false};}catch{cfg={ai:false};}
  if(cfg.prices&&cfg.prices.items){
    for(const p of PROC){const it=cfg.prices.items[p.key];if(it){p.price=it.launch;p.sub=it.monthly;}}
    const s0=PROC[0];
    FAQ['Сколько стоит?']=`Платите за каждый процесс: запуск разово и подписку в месяц. ${s0.k} — от ${money(s0.price)} за запуск и ${money(s0.sub)} в месяц. Точную цену назовёт менеджер после аудита.`;
  }else if('prices' in cfg){
    FAQ['Сколько стоит?']='Стоимость зависит от процессов и размера бизнеса — её посчитает менеджер на консультации. Закажите консультацию, это бесплатно.';
  }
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
    mode='ai';drawStyles();
    bsay('Здравствуйте! Я консультант Market Game, я — ИИ.\nРасскажите, чем занимается ваш бизнес и сколько в нём людей — соберу схему и покажу, что можно отдать ИИ уже сейчас. Или сразу закажите консультацию с менеджером.').then(()=>setChips(FIRST));
  }else{
    mode='script';
    if(how==='map'){bsay('Здравствуйте! Я консультант Market Game. Соберём схему вашего бизнеса: четыре вопроса.');STEPS.industry();}
    else STEPS.hello();
  }
}
function closeBot(){bot.hidden=true;launch.hidden=gameSeen;document.body.style.overflow='';if(opener&&opener.focus)opener.focus();}
document.addEventListener('click',(e)=>{
  if(e.target.closest('#mapMore')){const m=$('#bmap'),open=m.classList.toggle('map--open');e.target.closest('#mapMore').setAttribute('aria-expanded',String(open));e.target.closest('#mapMore').textContent=open?'Свернуть':'Крупнее';return;}
  const st=e.target.closest('[data-style]');if(st){pickStyle(st.dataset.style);return;}
  if(e.target.closest('[data-order]')){if(bot.hidden)openBot('order');me(ORDER);orderForm();return;}
  const o=e.target.closest('[data-bot]');if(o){openBot(o.getAttribute('data-bot'));return;}
  if(e.target.closest('[data-close]'))closeBot();
});
document.addEventListener('keydown',(e)=>{if(e.key==='Escape'&&!bot.hidden)closeBot();});

/* плавающая кнопка не нужна, пока виден ролик: у него свои кнопки */
let gameSeen=true;const seen=new Map();
const io=new IntersectionObserver((en)=>{en.forEach((e)=>seen.set(e.target,e.isIntersecting));gameSeen=[...seen.values()].some(Boolean);launch.hidden=gameSeen||!bot.hidden;},{threshold:.25});
if($('#intro')){io.observe($('#intro'));io.observe($('#intro .c3-bar'));}
}
