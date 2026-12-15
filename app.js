'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const topBar=$('#top'), menu=$('.menuBtn'), nav=$('#nav');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const medium=matchMedia('(max-width:1020px)');
function toggleMenu(open){
  if(open)sessionClose();
  topBar.classList.toggle('expanded',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  for(const node of all('main,footer'))node.inert=open;
  if(open)nav.querySelector('a').focus({preventScroll:true});
}
function sessionClose(){document.querySelector('dialog[open]')?.close()}
menu.addEventListener('click',()=>toggleMenu(!topBar.classList.contains('expanded')));
nav.querySelectorAll('a').forEach((a,i)=>{
  a.style.setProperty('--order',i);
});
topBar.addEventListener('click',e=>{if(e.target.closest('a'))toggleMenu(false)});
medium.addEventListener('change',()=>toggleMenu(false));
document.addEventListener('keydown',e=>{
  if(!topBar.classList.contains('expanded'))return;
  if(e.key==='Escape'){toggleMenu(false);menu.focus();return}
  if(e.key==='Tab'){
    const focusables=all('header a,header button');
    const first=focusables[0];
    if(e.shiftKey && document.activeElement===first){e.preventDefault();menu.focus()}
    else if(!e.shiftKey && document.activeElement===menu){e.preventDefault();first.focus()}
  }
});
const sections=all('nav a[href^="#"]').map(a=>[a,document.querySelector(a.hash)]);
let pending=false;
function onScroll(){
  pending=false;
  topBar.classList.toggle('scrolled',window.scrollY>64);
  let current=sections.filter(([,el])=>el.getBoundingClientRect().top<=innerHeight*.38).at(-1);
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)current=sections.at(-1);
  sections.forEach(([a])=>{if(a===current?.[0])a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  if(words.length){
    const y=phrase.getBoundingClientRect().top;
    words.forEach((word,i)=>{if(y<innerHeight*.92-i*15)word.classList.add('lit')});
    if(words.at(-1).classList.contains('lit'))words=[];
  }
}
function queueScroll(){if(!pending){pending=true;requestAnimationFrame(onScroll)}}
const phrase=$('.phrase');
let words=[];
if(!motion.matches){
  phrase.innerHTML=phrase.innerHTML.replace(/[А-Яа-яЁё.]+/g,'<span>$&</span>');
  words=all('.phrase span');
}
window.addEventListener('scroll',queueScroll,{passive:true});
window.addEventListener('resize',queueScroll);
window.addEventListener('pageshow',queueScroll);
onScroll();

const photos=[
  ['river','Дом у Живописного моста'],
  ['lounge','Зал с панорамными окнами'],
  ['steam','Русская парная на дровах'],
  ['deck','Терраса у реки'],
  ['dinner','Ужин у панорамных окон'],
  ['winter','Зимняя прорубь с подсветкой'],
  ['flowers','Праздничная сервировка']
];
const src=i=>'assets/'+photos[i][0]+'.webp';
const wrap=(n,len)=>(n%len+len)%len;
const thumbs=all('[data-slide-to]');
let slide=0,slideId=0;
async function showScene(index){
  const n=wrap(index,thumbs.length),id=++slideId;
  slide=n;
  thumbs.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
  const old=$('#scene'),next=new Image();
  next.src=src(n);next.alt=photos[n][1];next.dataset.shot=n;
  try{await next.decode()}catch{
    if(id===slideId){
      slide=Number(old.dataset.shot||0);
      thumbs.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===slide)));
      $('#sceneTitle').textContent='Фото не загрузилось. Выберите другой вид.';
    }
    return;
  }
  if(id!==slideId)return;
  next.width=next.naturalWidth;next.height=next.naturalHeight;
  old.removeAttribute('id');old.alt='';
  old.after(next);next.id='scene';
  $('#sceneTitle').textContent=next.alt;
  if(next.animate&&!motion.matches)await next.animate([{opacity:0},{opacity:1}],{duration:550,easing:'cubic-bezier(.22,1,.36,1)'}).finished;
  old.remove();
}
all('[data-slide]').forEach(el=>el.addEventListener('click',()=>showScene(slide+Number(el.dataset.slide))));
thumbs.forEach((el,i)=>el.addEventListener('click',()=>showScene(i)));
function swipe(node,change){
  let start;
  node.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  node.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))change(dx<0?1:-1);
    start=null;
  },{passive:true});
}
swipe($('.hero'),dir=>showScene(slide+dir));
const viewer=$('#viewer');
let active=0;
function view(i){
  active=wrap(i,photos.length);
  $('#full').src=src(active);$('#full').alt=photos[active][1];
  $('#current').textContent=(active+1)+' / '+photos.length;
  $('#caption').textContent=photos[active][1];
}
$('#full').onerror=()=>{$('#caption').textContent='Фото не загрузилось. Листайте дальше.'};
all('[data-photo]').forEach(el=>el.addEventListener('click',()=>{view(+el.dataset.photo);viewer.showModal()}));
all('[data-view]').forEach(el=>el.addEventListener('click',()=>view(active+Number(el.dataset.view))));
swipe($('#full'),dir=>view(active+dir));
viewer.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight')view(active+1);
  if(e.key==='ArrowLeft')view(active-1);
});
all('[data-open]').forEach(el=>el.addEventListener('click',()=>$('#'+el.dataset.open).showModal()));
all('[data-close]').forEach(el=>el.addEventListener('click',()=>el.closest('dialog').close()));
all('dialog').forEach(d=>d.addEventListener('click',e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
}));
const reviewShelf=$('#reviewsList'), reviews=all('#reviewsList li');
const reviewDialog=$('#reviewDetail'), reviewZoom=$('#reviewZoom');
const reviewMobile=matchMedia('(max-width:760px)');
const reviewTablet=matchMedia('(max-width:1160px)');
let firstReview=0, openReview=0;
function visibleCount(){return reviewMobile.matches?1:reviewTablet.matches?2:3}
function listReviews(index){
  const count=visibleCount();
  const pages=Math.ceil(reviews.length/count);
  firstReview=wrap(Math.floor(index/count),pages)*count;
  reviews.forEach((card,i)=>{card.hidden=i<firstReview||i>=firstReview+count});
  const end=Math.min(firstReview+count,reviews.length);
  $('#storyCount').textContent=(count>1&&end!==firstReview+1?`${firstReview+1}–${end}`:end)+' из '+reviews.length;
}
function nextReviews(direction){listReviews(firstReview+direction*visibleCount())}
function displayReview(index){
  openReview=wrap(index,reviews.length);
  const pictures=Array.from(reviews[openReview].querySelectorAll('img'),node=>{
    const img=node.cloneNode(true);
    img.loading='eager';
    return img;
  });
  const transcript=document.createElement('p');
  transcript.textContent=pictures[2].alt;
  reviewZoom.replaceChildren(...pictures,transcript);
  $('#reviewNumber').textContent=`Отзыв ${openReview+1} из ${reviews.length}`;
}
$('.readMode').addEventListener('click',event=>{
  const active=reviewZoom.classList.toggle('asText');
  event.currentTarget.setAttribute('aria-pressed',String(active));
});
function nextReview(direction){displayReview(openReview+direction)}
[reviewMobile,reviewTablet].forEach(m=>m.addEventListener('change',()=>listReviews(firstReview)));
all('[data-story]').forEach(button=>button.addEventListener('click',()=>nextReviews(Number(button.dataset.story))));
all('[data-review]').forEach(button=>button.addEventListener('click',()=>nextReview(Number(button.dataset.review))));
reviews.forEach((item,index)=>item.querySelector('button').addEventListener('click',()=>{
  displayReview(index);
  reviewDialog.showModal();
}));
function reviewKeys(event,move){
  if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
  event.preventDefault();
  move(event.key==='ArrowRight'?1:-1);
}
$('#reviews').addEventListener('keydown',e=>reviewKeys(e,dir=>{
  const focused=reviewShelf.contains(document.activeElement);
  nextReviews(dir);
  if(focused)reviews[firstReview].querySelector('button').focus({preventScroll:true});
}));
reviewDialog.addEventListener('keydown',e=>reviewKeys(e,nextReview));
swipe(reviewShelf,nextReviews);
swipe(reviewZoom,nextReview);
listReviews(0);

const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
const venues=all('input[name=venue]');
const trip=$('#tripDate');
const moscowDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());
trip.min=moscowDay();
trip.max='2099-12-31';
const tripLabel=new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
const limits={guests:[1,16],hours:[3,17]};
const names={small:'малый дом в Крылатском',large:'большой дом в Крылатском',ship:'прогулочный корабль в Крылатском',club:'плавучий дом в Строгине'};
const query=new URLSearchParams(location.search);
function read(key,defaultValue){
  const [min,max]=limits[key],n=Number(query.get(key));
  return n>=min&&n<=max&&Number.isInteger(n)?n:defaultValue;
}
const state={guests:read('guests',6),hours:read('hours',3)};
if(query.get('day')==='end')$('input[value=end]').checked=true;
function pickPlace(key){venues.find(el=>el.value===key).checked=true}
if(Object.hasOwn(names,query.get('venue')))pickPlace(query.get('venue'));
const plurals=new Intl.PluralRules('ru');
function unit(n,words){return n+' '+words[plurals.select(n)]}
function rental(guests,hours,end,type){
  const outing=type==='ship'||type==='club';
  const custom=outing||hours>=8;
  const price=(guests<=6?6000:guests<=10?7000:8000)+(end?1000:0);
  const packageAvailable=!outing&&hours===6;
  const duration=unit(hours,{one:'час',few:'часа',many:'часов'});
  const party=unit(guests,{one:'гость',few:'гостя',many:'гостей'});
  const days=end?'с пятницы по воскресенье':'с понедельника по четверг';
  const sum=price*hours;
  const total=custom?'По запросу':money(sum);
  const billed=type==='ship'?'Прогулка на ':type==='club'?'Плавучий дом на ':'Весь дом на ';
  const tier=guests<=6?'Цена одинакова для 1–6 гостей.':guests<=10?'Тариф для компании из 7–10 человек.':'Тариф для компании из 11–16 человек.';
  const share=custom||guests===1?'':`Если платить поровну — ${sum%guests?'около ':'по '}${money(sum/guests)} с человека.`;
  return {outing,custom,price,packageAvailable,duration,party,days,total,billed,tier,share};
}
function calculate(sync=true){
  const {guests,hours}=state;
  const big=guests>10;
  const moved=big&&venues[0].checked;
  if(moved)pickPlace('large');
  venues[0].disabled=big;
  const type=venues.find(el=>el.checked).value;
  const day=$('[name=day]:checked').value;
  const end=day==='end';
  const {outing,custom,price,packageAvailable,duration,party,days,total,billed,tier,share}=rental(guests,hours,end,type);
  $('#guests').value=guests;$('#hours').value=hours;
  all('[data-change]').forEach(el=>{
    const key=el.dataset.change;
    el.disabled=state[key]===limits[key][Number(el.dataset.by)>0?1:0];
  });
  $('#hint').textContent=big?(moved?'Выбран большой дом. ':'')+'Малый дом вмещает до 10 гостей.':'';
  $('#compareParty').textContent=`${party}, ${duration}, ${days}. ${hours===6?'Суммы по часовому тарифу.':'Стоимость за всю компанию.'}`;
  for(const button of all('[data-choose]')){
    const key=button.dataset.choose;
    const full=big&&key==='small';
    const current=key===type;
    const open=hours<8&&(key==='small'||key==='large');
    $('#rate-'+key).textContent=full?'Не подходит':open?money(price)+'/ч':'По запросу';
    $('#sum-'+key).textContent=full?'До 10 человек':open?money(price*hours):'Цена по запросу';
    button.disabled=full;
    button.textContent=full?'Недоступно':current?'Выбрано':'Выбрать';
    button.setAttribute('aria-pressed',String(current));
    button.setAttribute('aria-label',`${button.textContent} · ${names[key]}`);
  }
  $('#billTitle').textContent=billed+duration;
  $('#shortTitle').textContent=billed+duration;
  $('#shortPrice').textContent=total;
  $('#total').textContent=total;
  $('#linePrice').hidden=$('#tier').hidden=custom;
  $('#linePrice').textContent=custom?'':money(price)+' за час × '+duration;
  $('#tier').textContent=custom?'':tier+(hours===3?' Это минимальная сумма за аренду дома.':'');
  $('#perGuest').hidden=!share;
  $('#perGuest').textContent=share;
  $('#locationSummary').textContent=names[type][0].toUpperCase()+names[type].slice(1);
  $('#party').textContent=party+', '+days;
  $('#packages').hidden=!packageAvailable;
  $('#explain').textContent=outing?'Уточните маршрут, время отправления и стоимость прогулки у администратора.':hours>=8?'При аренде от восьми часов стоимость рассчитывают индивидуально.':packageAvailable?'Сумма по часовому тарифу. В онлайн-записи есть отдельный тариф на шесть часов. Он может быть выгоднее.':'Расчёт без скидок и подарочных часов. Итоговую цену подтвердит администратор.';
  const date=trip.value && trip.validity.valid ? tripLabel.format(trip.valueAsDate).replace(/[\s\u00a0]*г\.$/,'') : '';
  const when=guests===1?'Хочу забронировать для себя '+(date?'на '+date:'в один из дней '+days):'Хотим приехать '+(date||'в один из дней '+days)+', нас '+guests;
  const txt='Здравствуйте! Интересует '+names[type]+' на '+duration+'. '+when+'. Подскажите, пожалуйста, какое время свободно и сколько будет стоить аренда?';
  $('#request').value=txt;
  $('#bookingNote').textContent=trip.value&&!date?'Выберите дату начиная с сегодняшнего дня. Пока расчёт без даты.':(end?'Пт – Вс':'Пн – Чт')+' · '+(custom?'Цена по запросу':total+' за весь дом на '+duration+(packageAvailable?' по часовому тарифу':''));
  $('#bookingPackages').hidden=custom;
  $('#tg').href='https://t.me/artbanya2020?text='+encodeURIComponent(txt);
  $('#messageStatus').textContent=$('#copyState').textContent='';
  if((sync||moved)&&location.protocol!=='file:'){
    const link=new URL(location.href);
    for(const [k,v] of Object.entries({guests,hours,day,venue:type}))link.searchParams.set(k,v);
    history.replaceState(null,'',link);
  }
}
all('[data-change]').forEach(el=>el.addEventListener('click',()=>{
  const key=el.dataset.change;state[key]+=Number(el.dataset.by);calculate();
}));
venues.forEach(el=>el.addEventListener('change',()=>calculate()));
all('[data-choose]').forEach(el=>el.addEventListener('click',()=>{
  pickPlace(el.dataset.choose);
  calculate();
  $('#compare').close();
  venues.find(el=>el.checked).focus({preventScroll:true});
  if(medium.matches)$('#estimate').scrollIntoView({block:'start'});
}));
all('input[name=day]').forEach(el=>el.addEventListener('change',()=>{trip.value='';calculate()}));
trip.addEventListener('change',()=>{
  trip.min=moscowDay();
  if(trip.value && trip.validity.valid){
    const weekend=[0,5,6].includes(trip.valueAsDate.getUTCDay());
    $(weekend?'input[value=end]':'input[value=week]').checked=true;
  }
  calculate();
});
calculate(false);
if('IntersectionObserver' in window){
  const shortcut=$('.fastTotal');
  const observer=new IntersectionObserver(([entry])=>{
    shortcut.classList.toggle('offscreen',entry.isIntersecting);
  },{rootMargin:'0px 0px -125px 0px'});
  observer.observe($('#estimate'));
}
async function copyText(){
  const target=$('#request'),dialog=$('#booking');
  try{
    await navigator.clipboard.writeText(target.value);
    $(dialog.open?'#messageStatus':'#copyState').textContent='Запрос скопирован. Вставьте его в чат.';
  }catch{
    if(!dialog.open)dialog.showModal();
    target.focus();target.select();target.setSelectionRange(0,target.value.length);
    $('#messageStatus').textContent='Выделите и скопируйте текст вручную.';
  }
}
$('#copy').onclick=$('#copyMessage').onclick=copyText;
