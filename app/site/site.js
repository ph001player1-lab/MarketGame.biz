// Сайт marketgame.biz: консультант. Вступительный ролик «Живой город» — в city.js.
// Язык берётся из <html lang>: русская страница — /, английская — /en/.
{
const $=(s)=>document.querySelector(s);
const esc=(t)=>String(t).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const EN=/^en/i.test(document.documentElement.lang);
const t=(ru,en)=>EN?en:ru;
const DOC=EN?'/en':'';

/* ============ консультант Market Game ============
   Если на сервере есть ключ Claude API, разговор ведёт ИИ (/api/chat):
   он задаёт вопросы, рисует схему бизнеса и сам отправляет заявку после
   «да». Если ИИ недоступен — короткий сценарий с формой (/api/lead). */
let cfg=null;
// Цены: на русской странице — в валюте для клиентов (рубли), на английской — в валюте прайса (доллары)
const money=(n)=>{const p=cfg&&cfg.prices;const c=(EN&&p&&p.baseCurrency)||(p&&p.currency)||'USD';return c==='RUB'?n.toLocaleString('ru-RU')+' ₽':(c==='EUR'?'€':'$')+n.toLocaleString('en-US');};
const PROC=[{k:t('Продажи','Sales'),key:'sales',price:600,sub:90},{k:t('Маркетинг','Marketing'),key:'marketing',price:900,sub:150},{k:t('Производство','Production'),key:'ops',price:1200,sub:120},{k:t('Финансы','Finance'),key:'finance',price:1500,sub:180},{k:t('Логистика','Logistics'),key:'logistics',price:900,sub:90},{k:t('Персонал','HR'),key:'hr',price:600,sub:60}];
const NAME=Object.fromEntries(PROC.map((p)=>[p.key,p.k]));
const KEYOF=Object.fromEntries(PROC.map((p)=>[p.k,p.key]));
const PITCH={
 sales:t('ИИ-менеджер выучит ваш скрипт за один день, а вам нужен один сильный продавец вместо отдела','an AI sales manager learns your script in one day, and you need one strong salesperson instead of a department'),
 marketing:t('контент-завод, ИИ-SMM и ИИ-таргетолог работают по брифу одного маркетолога','a content factory, AI SMM and AI ad targeting work from one marketer’s brief'),
 finance:t('расходы и оплаты из рабочих чатов раскладываются сами, касса сходится каждый день','expenses and payments from work chats sort themselves, the books balance every day'),
 ops:t('заявки, расписание и документы по фото — без отдельного диспетчера и кладовщика','orders, schedules and documents from photos — without a separate dispatcher or storekeeper'),
 logistics:t('маршруты и статусы клиентам — без отдельного диспетчера','routes and status updates for customers — without a separate dispatcher'),
 hr:t('ИИ-рекрутер отбирает кандидатов, помощник вводит новичков в работу','an AI recruiter screens candidates, an assistant onboards newcomers')
};
const MAPN=['marketing','sales','ops','finance','logistics','hr'].map((k)=>[NAME[k],NAME[k]]);
const IND=EN?['Services','Retail','Production','Food service','Salon or clinic','Construction and repair','Other']:['Услуги','Торговля','Производство','Общепит','Салон или клиника','Стройка и ремонт','Другое'];
const SIZE=['1–5','6–15','16–50',t('Больше 50','More than 50')];
const COST=t('Сколько стоит?','How much is it?');
const MAPQ=t('Соберём схему','Map my business');
const LEAVE=t('Оставить контакт','Leave a contact');
const ASK=t('Задать вопрос','Ask a question');
const FAQ={
 [COST]:t('Платите за каждый процесс: запуск разово и подписку в месяц. Продажи — от $600 за запуск и $90 в месяц. Точную цену называем после аудита.','You pay per process: a one-time launch and a monthly subscription. Sales — from $600 to launch and $90 a month. The exact price comes after an audit.'),
 [t('Заменит ли ИИ сотрудников?','Will AI replace employees?')]:t('ИИ забирает рутину и объём. Вам нужен один сильный человек на процесс: он ставит задачи ИИ и проверяет результат. Те, кто работает руками, остаются.','AI takes over routine and volume. You need one strong person per process: they set tasks for AI and check the result. Hands-on staff stay.'),
 [t('Как быстро ИИ выучит наш скрипт?','How fast will AI learn our script?')]:t('За один день: загружаем скрипт, прайс и ответы на частые вопросы, проверяем на тестовых диалогах и запускаем.','In one day: we load your script, price list and FAQ answers, test on sample conversations and launch.')
};
const B={industry:'',size:'',procs:[],pains:[],st:null,done:false,name:'',via:'',contact:''};
const log=$('#log'),bchips=$('#bchips'),bot=$('#bot'),launch=$('#launch');
let bstep='',started=false,sel=[],opener=null,q=Promise.resolve();
let mode='',chatId=null,aiBusy=false,ctx='',leadSent=false;
/* стиль ответа выбирает посетитель; null — ещё не выбирал (консультант отвечает дружелюбно) */
let STYLE=null;
const STYLES=EN?{friendly:'Friendly',business:'Businesslike',short:'Brief',detailed:'Detailed'}:{friendly:'Дружелюбно',business:'По-деловому',short:'Коротко',detailed:'Подробно'};
const utm={};
/* Учёт для портала: случайный номер браузера, без IP и куки */
let vid='';
try{vid=localStorage.getItem('mg_vid')||'';if(!vid){vid=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('mg_vid',vid);}}catch{vid=Math.random().toString(36).slice(2)+Date.now().toString(36);}
const track=(kind,extra)=>{fetch('/api/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind,vid,...extra})}).catch(()=>{});};
try{new URLSearchParams(location.search).forEach((v,k)=>{if(/^utm_|^ref$/.test(k))utm[k]=v.slice(0,80);});}catch{}
/* Маркетинг: откуда пришёл посетитель — метки ссылки или сайт, с которого перешли (только адрес сайта, без личных данных) */
let refHost='';try{refHost=document.referrer?new URL(document.referrer).origin:'';}catch{}
track('visit',{src:{utm_source:utm.utm_source||utm.ref||'',utm_medium:utm.utm_medium||'',utm_campaign:utm.utm_campaign||'',ref:refHost,page:location.pathname.slice(0,120)}});
/* Ответы владельца, если он взял разговор на себя */
let ownerAfter=0,ownerNoted=false,heldNoted=false;
async function pollOwner(){
  if(!chatId||bot.hidden)return;
  try{
    const r=await fetch(`/api/chat/${encodeURIComponent(chatId)}?after=${ownerAfter}`);if(!r.ok)return;
    const d=await r.json();
    for(const m of d.messages){addMsg('owner','<b>'+t('Менеджер Market Game','Market Game manager')+'</b>\n'+esc(m.text));ownerAfter=m.i+1;}
  }catch{}
}
setInterval(pollOwner,4000);

function addMsg(who,html){const d=document.createElement('div');d.className='msg msg--'+who;d.innerHTML=html;log.appendChild(d);log.scrollTop=log.scrollHeight;return d;}
function typing(){const el=document.createElement('div');el.className='msg msg--bot msg--typing';el.textContent=t('печатает…','typing…');log.appendChild(el);log.scrollTop=log.scrollHeight;return el;}
function bsay(html,after){
  q=q.then(()=>new Promise((res)=>{const tp=typing();
    setTimeout(()=>{tp.remove();const d=addMsg('bot',html);if(after)after(d);res();},reduce?150:550);}));
  return q;
}
function setChips(list,multi){sel=[];bchips.innerHTML=list.map((c)=>`<button type="button" class="bchip" data-v="${esc(c)}"${multi?' aria-pressed="false"':''}>${esc(c)}</button>`).join('')+(multi?`<button type="button" class="bchip bchip--go" data-go disabled>${t('Готово','Done')}</button>`:'');}
function me(text){addMsg('me',esc(text));bchips.innerHTML='';}

function drawMap(){
  $('#mapT').innerHTML=t('Схема вашего бизнеса','Your business map')+(B.industry?` <span>· ${esc(B.industry)}${B.size?', '+esc(B.size)+(/\d$/.test(B.size)?t(' сотр.',' staff'):''):''}</span>`:'');
  $('#city').innerHTML=MAPN.map(([k,short])=>{
    let s;
    if(B.st){const v=B.st[KEYOF[k]];s=!v?'off':v==='pain'?'red':v==='ok'?'ok':'on';}
    else{const show=B.procs.includes(k);s=!show?'off':!B.done?'on':B.pains.includes(k)?'red':'ok';}
    return `<div class="bld" data-s="${s}"><svg viewBox="0 0 44 40" aria-hidden="true"><path d="M5 38V16L22 5l17 11v22ZM16 38V27h12v11"/></svg>${short}${s==='red'?' !':''}</div>`;
  }).join('');
  const red=B.st?Object.values(B.st).includes('pain'):B.done;
  $('#mapHint').textContent=red?t('Красное — здесь труднее всего. С этого и начнём.','Red is where it’s hardest. That’s where we start.'):t('Блоки появятся по ходу разговора.','Blocks appear as we talk.');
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
  const tp=typing();
  try{
    const res=await fetch('/api/chat',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({chatId,text,page:location.pathname,utm,context:ctx,style:STYLE,lang:EN?'en':'ru',vid})});
    const data=await res.json().catch(()=>({}));
    tp.remove();
    if(res.status===429&&data.error==='chat_too_long'){addMsg('bot',esc(t(data.message,'This conversation got long — leave your contact and the team will continue in person.')));mode='script';contactForm();return;}
    if(!res.ok)throw new Error(data.error||String(res.status));
    if(data.held){/* охранник: разговор на паузе или заблокирован — одна нейтральная фраза */
      if(data.chatId)chatId=data.chatId;
      if(!heldNoted){heldNoted=true;addMsg('bot',esc(data.notice||''));}
      return;
    }
    chatId=data.chatId;
    if(data.human){
      if(!ownerNoted){ownerNoted=true;addMsg('bot',t('Сообщение у менеджера Market Game — он ответит здесь же.','Your message is with a Market Game manager — they will reply right here.'));}
      return;
    }
    addMsg('bot',esc(data.reply));
    applyMap(data.map);
    if(data.leadId)leadSent=true;
    setChips(data.options||[]);
  }catch(err){
    tp.remove();
    toScript();
  }finally{aiBusy=false;}
}
function toScript(){
  mode='script';
  bsay(t('Связь с ИИ прервалась. Давайте я соберу схему по короткому сценарию — это тоже займёт пару минут.','The connection to the AI dropped. Let me map your business with a short script — it also takes a couple of minutes.')).then(()=>{
    if(B.industry)STEPS.procs();else STEPS.industry();
  });
}

/* ---------- сценарий ---------- */
const STEPS={
 hello:()=>bsay(t('Здравствуйте! Я консультант Market Game.\nЗа пару минут соберу схему вашего бизнеса: какие процессы можно отдать ИИ и где вам хватит одного сильного человека вместо отдела.','Hello! I’m the Market Game consultant.\nIn a couple of minutes I’ll map your business: which processes can go to AI and where one strong person can replace a department.')).then(()=>{bstep='hello';setChips(FIRST);}),
 industry:()=>bsay(t('Чем занимается ваш бизнес?','What does your business do?')).then(()=>{bstep='industry';setChips(IND);}),
 size:()=>bsay(t('Сколько у вас сотрудников?','How many employees do you have?')).then(()=>{bstep='size';setChips(SIZE);}),
 procs:()=>bsay(t('Какие процессы есть в вашем бизнесе? Можно выбрать несколько.','Which processes does your business have? You can pick several.')).then(()=>{bstep='procs';setChips(MAPN.map((m)=>m[0]),true);}),
 pains:()=>bsay(t('Где сейчас труднее всего — с людьми или с результатом? Можно выбрать несколько.','Where is it hardest right now — with people or with results? You can pick several.')).then(()=>{bstep='pains';setChips(B.procs.slice(),true);})
};
function rec(){
  const red=PROC.filter((p)=>B.pains.includes(p.k));
  const pool=red.length?red:PROC.filter((p)=>B.procs.includes(p.k));
  return {first:pool[0]||PROC[0],rest:pool.slice(1).map((p)=>p.k)};
}
function result(){
  B.done=true;B.st=null;drawMap();
  const r=rec();
  bsay(t(`Схема готова. Красные зоны: ${B.pains.length?B.pains.join(', '):'нет'}.`,`Your map is ready. Red zones: ${B.pains.length?B.pains.join(', '):'none'}.`));
  const price=cfg&&cfg.prices===null?t('\nСтоимость посчитает менеджер на консультации.','\nA manager will work out the price at the consultation.')
    :t(`\nОриентир: ${money(r.first.price)} за запуск и ${money(r.first.sub)} в месяц. Точную цену назовём после аудита.`,`\nBallpark: ${money(r.first.price)} to launch and ${money(r.first.sub)} a month. The exact price comes after an audit.`);
  bsay(t(`Начать стоит с процесса «${r.first.k}»: ${PITCH[r.first.key]}.`,`Start with ${r.first.k}: ${PITCH[r.first.key]}.`)+(r.rest.length?t(` Дальше — ${r.rest.join(', ')}.`,` Then ${r.rest.join(', ')}.`):'')+price);
  bsay(t('План: разговор на 30 минут, бесплатно → аудит → макет → запуск первого процесса.\nОставите контакт? Пришлю схему и план.','The plan: a free 30-minute call → audit → mock-up → launch of the first process.\nLeave a contact? I’ll send the map and the plan.')).then(()=>{bstep='result';setChips([ORDER,ASK]);});
}
/* ---------- заявка на консультацию: имя, контакт и число сотрудников, затем подтверждение ---------- */
// значения способа связи сервер принимает как есть; на английской странице подпись у телефона своя
const VIAS=['WhatsApp','Telegram','Телефон'];
const VIA_LABEL={WhatsApp:'WhatsApp',Telegram:'Telegram','Телефон':t('Телефон','Phone')};
const ORDER=t('Заказать консультацию','Book a consultation');
/* быстрые ответы на первое приветствие: заказ, две частые боли и цена */
const LOSE=t('Теряем заявки','We lose leads'),SHORT=t('Не хватает людей','Short on staff');
const FIRST=[ORDER,LOSE,SHORT,COST];
const SEED={[LOSE]:[NAME.sales,t('заявки — это продажи','leads are sales')],[SHORT]:[NAME.hr,t('люди — это персонал','people are HR')]};
const isMax=(s)=>/(^|[^a-zа-яё0-9_@])(max|макс)([^a-zа-яё0-9_]|$)/i.test(s);
function checkContact(via,c){
  if(isMax(c))return t('С мессенджером MAX мы не работаем. Укажите телефон, WhatsApp или Telegram.','We don’t work with the MAX messenger. Please give a phone number, WhatsApp or Telegram.');
  const digits=c.replace(/\D/g,'');
  if(via==='Telegram')return /^@?[A-Za-z0-9_]{4,32}$/.test(c.replace(/^https?:\/\/t\.me\//,''))||digits.length>=10?'':t('Укажите ник в Telegram (@имя) или номер телефона.','Give your Telegram username (@name) or a phone number.');
  return digits.length>=10&&digits.length<=15?'':t('Укажите номер полностью, с кодом страны.','Give the full number with the country code.');
}
function orderForm(){
  if(leadSent){bsay(t('Заявка на консультацию уже у менеджера: он свяжется с вами в рабочее время.','Your consultation request is already with a manager: they will contact you during working hours.'));return;}
  bchips.innerHTML='';
  bsay(t('Оставьте заявку на консультацию по проекту: менеджер договорится с вами о созвоне. Нужны имя, контакт и сколько людей в бизнесе.','Book a project consultation: a manager will arrange a call with you. We need your name, a contact and how many people work in the business.'),(d)=>{
    const shown=Date.now();
    const f=document.createElement('form');f.className='cf';f.noValidate=true;
    const sizes=['1–5','6–15','16–50','51–200',t('Больше 200','More than 200')];
    f.innerHTML=`<input id="cfName" placeholder="${t('Имя','Name')}" autocomplete="name" aria-label="${t('Имя','Name')}" value="${esc(B.name||'')}">
      <select id="cfVia" aria-label="${t('Как связаться','How to reach you')}">${VIAS.map((v)=>`<option value="${v}"${B.via===v?' selected':''}>${VIA_LABEL[v]}</option>`).join('')}</select>
      <input id="cfContact" placeholder="${t('Номер WhatsApp','WhatsApp number')}" autocomplete="tel" aria-label="${t('Контакт','Contact')}" value="${esc(B.contact||'')}">
      <select id="cfSize" aria-label="${t('Сколько сотрудников','How many employees')}"><option value="">${t('Сколько сотрудников?','How many employees?')}</option>${sizes.map((v)=>`<option${B.size===v?' selected':''}>${v}</option>`).join('')}</select>
      <input id="cfNote" placeholder="${t('Удобное время или вопрос (необязательно)','A convenient time or a question (optional)')}" aria-label="${t('Комментарий','Comment')}">
      <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
      <p class="cf__err" id="cfErr" hidden></p>
      <button class="btn" type="submit">${t('Далее','Next')}</button>`;
    d.appendChild(f);log.scrollTop=log.scrollHeight;
    const via=$('#cfVia'),ci=$('#cfContact');
    const hint=()=>{ci.placeholder=via.value==='Telegram'?t('@ник или номер','@username or number'):(via.value==='WhatsApp'?t('Номер WhatsApp','WhatsApp number'):t('Номер телефона','Phone number'));};
    via.addEventListener('change',hint);hint();
    f.addEventListener('submit',(e)=>{
      e.preventDefault();
      const n=$('#cfName').value.trim(),v=via.value,c=ci.value.trim(),size=$('#cfSize').value,note=$('#cfNote').value.trim(),err=$('#cfErr');
      const bad=!n?t('Как к вам обращаться?','What’s your name?'):!c?t('Оставьте контакт: телефон, WhatsApp или Telegram.','Leave a contact: phone, WhatsApp or Telegram.'):checkContact(v,c)||(!size?t('Сколько людей работает в бизнесе?','How many people work in the business?'):'');
      if(bad){err.textContent=bad;err.hidden=false;return;}
      B.name=n;B.via=v;B.contact=c;B.size=size;B.note=note;f.remove();
      confirmOrder(shown,f.elements.website.value);
    });
    setTimeout(()=>$('#cfName').focus(),50);
  });
}
function confirmOrder(shown,trap){
  const lines=[`${t('Имя','Name')}: ${esc(B.name)}`,`${esc(VIA_LABEL[B.via]||B.via)}: ${esc(B.contact)}`,`${t('Сотрудников','Employees')}: ${esc(B.size)}`];
  if(B.note)lines.push(`${t('Комментарий','Comment')}: ${esc(B.note)}`);
  if(B.industry)lines.push(`${t('Бизнес','Business')}: ${esc(B.industry)}`);
  bsay(t('Передам менеджеру заявку на консультацию:\n','I’ll pass this consultation request to a manager:\n')+lines.join('\n')+(chatId?t('\nИ приложу наш разговор, чтобы вас не переспрашивали.','\nI’ll attach our conversation so you don’t have to repeat yourself.'):'')+t('\nВсё верно, отправляю?','\nIs everything right — shall I send it?'),(d)=>{
    const row=document.createElement('div');row.className='cf__row';
    row.innerHTML=`<button class="btn" type="button" data-ok>${t('Да, отправить','Yes, send it')}</button><button class="btn btn--line" type="button" data-fix>${t('Исправить','Edit')}</button><p class="cf__legal">${t(`Отправляя заявку, вы соглашаетесь с <a href="${DOC}/privacy" target="_blank" rel="noopener">политикой конфиденциальности</a> и даёте <a href="${DOC}/consent" target="_blank" rel="noopener">согласие на обработку данных</a>.`,`By sending the request, you agree to the <a href="${DOC}/privacy" target="_blank" rel="noopener">privacy policy</a> and give your <a href="${DOC}/consent" target="_blank" rel="noopener">consent to data processing</a>.`)}</p>`;
    d.appendChild(row);log.scrollTop=log.scrollHeight;
    row.querySelector('[data-fix]').addEventListener('click',()=>{row.remove();me(t('Исправить','Edit'));orderForm();});
    const ok=row.querySelector('[data-ok]');
    ok.addEventListener('click',async()=>{
      ok.disabled=true;ok.textContent=t('Отправляю…','Sending…');
      const procs=(B.pains.length?B.pains:B.procs).map((k)=>KEYOF[k]).filter(Boolean);
      // комментарий читает владелец — по-русски
      const comment=[EN&&'С английской версии сайта.','Хочет консультацию по проекту: созвон с менеджером.',B.note,B.industry&&('Бизнес: '+B.industry),B.pains.length&&('Красные зоны: '+B.pains.join(', '))].filter(Boolean).join(' ');
      let res=null,data={};
      try{res=await fetch('/api/lead',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({name:B.name,via:B.via,contact:B.contact,size:B.size,processes:procs,comment,chatId,elapsed:Date.now()-shown,website:trap,lang:EN?'en':'ru',vid})});data=await res.json().catch(()=>({}));}catch{}
      if(!res||!res.ok){ok.disabled=false;ok.textContent=t('Да, отправить','Yes, send it');addMsg('bot',esc(data.message||t('Не получилось отправить. Попробуйте ещё раз через минуту.','Couldn’t send it. Please try again in a minute.')));return;}
      row.remove();me(t('Да, отправить','Yes, send it'));leadSent=true;const qb=$('#bot [data-order]');if(qb){qb.disabled=true;qb.lastChild.textContent=t('Заявка у менеджера ✓','Request sent ✓');}
      bsay(t(`Спасибо, ${esc(B.name)}! Заявка у менеджера Market Game: он ${B.via==='Телефон'?'позвонит вам':'напишет вам в '+esc(B.via)} в рабочее время и договорится о созвоне.`,`Thank you, ${esc(B.name)}! Your request is with a Market Game manager: they will ${B.via==='Телефон'?'call you':'message you on '+esc(B.via)} during working hours to arrange a call.`)).then(()=>{bstep='done';setChips([]);});
    });
  });
}
const contactForm=orderForm;
function faqChips(last){setChips(Object.keys(FAQ).concat([last]));}
function answer(v){
  if(v===ORDER||v===LEAVE||/^(заказать консультацию|book a consultation)/i.test(v)){me(v);orderForm();return;}
  if(mode==='ai'){me(v);aiSend(v);return;}
  if(bstep==='hello'){me(v);
    if(SEED[v]){B.seed=SEED[v][0];bsay(t(`Понял: ${SEED[v][1]}, отмечу их красным. Соберём схему вашего бизнеса — это минута.`,`Got it: ${SEED[v][1]}, I’ll mark them red. Let’s map your business — it takes a minute.`));STEPS.industry();return;}
    if(FAQ[v]){bsay(FAQ[v]).then(()=>{bstep='faq';faqChips(MAPQ);});return;}
    if(v===MAPQ)STEPS.industry();else bsay(t('Спрашивайте. Например:','Go ahead and ask. For example:')).then(()=>{bstep='faq';faqChips(MAPQ);});return;}
  if(bstep==='faq'||bstep==='faq2'){me(v);if(v===MAPQ){STEPS.industry();return;}if(v===LEAVE){contactForm();return;}const back=bstep;
    bsay(FAQ[v]||t('Подробно ответит команда: оставьте контакт, и вам напишут.','The team will answer in detail: leave a contact and they will get back to you.')).then(()=>{bstep=back;faqChips(back==='faq'?MAPQ:ORDER);});return;}
  if(bstep==='industry'){B.industry=v;me(v);drawMap();STEPS.size();return;}
  if(bstep==='size'){B.size=v;me(v);drawMap();STEPS.procs();return;}
  if(bstep==='result'){me(v);if(v===LEAVE)contactForm();else bsay(t('Спрашивайте. Например:','Go ahead and ask. For example:')).then(()=>{bstep='faq2';faqChips(ORDER);});return;}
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
  bsay(t('Подробно на этот вопрос ответит команда. Соберём схему или оставите контакт?','The team will answer this in detail. Shall we map your business, or will you leave a contact?')).then(()=>{bchips.innerHTML=keep||'';if(!keep)setChips([ORDER,MAPQ]);bstep=bstep||'faq';});
});
function drawStyles(){
  const box=$('#bstyle');if(!box)return;
  const names=EN?STYLES:(cfg&&cfg.styles)||STYLES;
  box.innerHTML=`<span>${t('Как отвечать:','Reply style:')}</span>`+Object.entries(names).map(([k,v])=>`<button type="button" data-style="${k}" aria-pressed="${(STYLE||'friendly')===k}">${esc(v)}</button>`).join('');
  box.hidden=mode!=='ai';
}
function pickStyle(k){
  const names=EN?STYLES:(cfg&&cfg.styles)||STYLES;
  if(!names[k]||(STYLE||'friendly')===k&&STYLE)return;
  STYLE=k;drawStyles();
  addMsg('note',t('Стиль ответа: ','Reply style: ')+esc(names[k]));
  if(chatId)fetch('/api/style',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chatId,style:k})}).catch(()=>{});
}
async function loadConfig(){
  if(cfg)return cfg;
  try{const r=await fetch('/api/config');cfg=r.ok?await r.json():{ai:false};}catch{cfg={ai:false};}
  if(cfg.prices&&cfg.prices.items){
    for(const p of PROC){const it=cfg.prices.items[p.key];if(it){p.price=EN&&it.baseLaunch!=null?it.baseLaunch:it.launch;p.sub=EN&&it.baseMonthly!=null?it.baseMonthly:it.monthly;}}
    const s0=PROC[0];
    FAQ[COST]=t(`Платите за каждый процесс: запуск разово и подписку в месяц. ${s0.k} — от ${money(s0.price)} за запуск и ${money(s0.sub)} в месяц. Точную цену назовёт менеджер после аудита.`,`You pay per process: a one-time launch and a monthly subscription. ${s0.k} — from ${money(s0.price)} to launch and ${money(s0.sub)} a month. A manager will give the exact price after an audit.`);
  }else if('prices' in cfg){
    FAQ[COST]=t('Стоимость зависит от процессов и размера бизнеса — её посчитает менеджер на консультации. Закажите консультацию, это бесплатно.','The price depends on the processes and the size of the business — a manager will work it out at the consultation. Book one, it’s free.');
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
  if(sub)sub.textContent=c.ai?t('ИИ · отвечает сразу','AI · replies instantly'):t('отвечает сразу','replies instantly');
  if(c.ai){
    mode='ai';drawStyles();
    bsay(t('Здравствуйте! Я консультант Market Game, я — ИИ.\nРасскажите, чем занимается ваш бизнес и сколько в нём людей — соберу схему и покажу, что можно отдать ИИ уже сейчас. Или сразу закажите консультацию с менеджером.','Hello! I’m the Market Game consultant, and I’m an AI.\nTell me what your business does and how many people work in it — I’ll map it and show what you can hand over to AI right now. Or book a consultation with a manager straight away.')).then(()=>setChips(FIRST));
  }else{
    mode='script';
    if(how==='map'){bsay(t('Здравствуйте! Я консультант Market Game. Соберём схему вашего бизнеса: четыре вопроса.','Hello! I’m the Market Game consultant. Let’s map your business: four questions.'));STEPS.industry();}
    else STEPS.hello();
  }
}
function closeBot(){bot.hidden=true;launch.hidden=gameSeen;document.body.style.overflow='';if(opener&&opener.focus)opener.focus();}
document.addEventListener('click',(e)=>{
  if(e.target.closest('#mapMore')){const m=$('#bmap'),open=m.classList.toggle('map--open');e.target.closest('#mapMore').setAttribute('aria-expanded',String(open));e.target.closest('#mapMore').textContent=open?t('Свернуть','Collapse'):t('Крупнее','Expand');return;}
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
