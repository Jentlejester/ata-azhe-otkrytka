const defaults = {
  "year": "2027",
  "recipients": "Ата и Галя",
  "photo": "",
  "paragraphs": [
    "Родные мои, я так люблю ваши долгие чаепития! На столе мандарины, в пиалах горячий чай, и кто-нибудь обязательно начинает рассказывать историю, которую все уже знают. А смеёмся мы каждый раз как в первый.",
    "Спасибо вам за то, что рядом с вами я всегда чувствую себя любимой. Я хочу, чтобы в новом году у нас было ещё больше таких вечеров и чтобы я почаще обнимала вас обоих.",
    "Дорогие Ата и Галя, будьте здоровы и живите долго-долго! Пусть в вашем доме всегда будет достаток, а за дастарханом почаще собирается вся наша семья."
  ],
  "signature": "Крепко обнимаю. Ваша внучка",
  "secrets": {
    "tree": {
      "title": "Зажигаем ёлку!",
      "message": "Дорогие Ата и Галя, а помните, как в детстве хотелось выключить весь свет и оставить только огоньки на ёлке? Давайте так и сделаем!"
    },
    "fire": {
      "title": "У огня",
      "message": "Вот бы сейчас сесть рядом с вами и послушать, как вы встречали Новый год, когда были маленькими."
    },
    "cat": {
      "title": "Мур-мур…",
      "message": "Кажется, кто-то занял самое тёплое место. А я всё равно выбрала бы место между вами!"
    },
    "gift": {
      "title": "Вам посылка!",
      "message": "Внутри целый год моих объятий. Первые два можно забрать прямо сейчас!"
    },
    "tea": {
      "title": "Ещё по пиале?",
      "message": "Люблю, когда вы говорите «Ну ещё по одной» и мы остаёмся за столом ещё на целый час."
    }
  },
  "wishes": [
    {
      "label": "Здоровье",
      "symbol": "♡",
      "caption": "Звезда здоровья",
      "result": "Пусть каждое утро начинается с улыбки, а сил хватает и на любимые дела, и на долгие прогулки вдвоём!"
    },
    {
      "label": "Удача",
      "symbol": "✧",
      "caption": "Звезда удачи",
      "result": "Пусть вам обоим везёт и в больших делах, и в мелочах. И пусть исполнится ваша давняя мечта!"
    },
    {
      "label": "Благополучие",
      "symbol": "☾",
      "caption": "Звезда благополучия",
      "result": "Пусть в вашем доме будет мир и достаток, на душе спокойно, а рядом всегда будут те, кто вас любит."
    }
  ]
};

async function start() {
  let POSTCARD = defaults;
  if (location.protocol !== 'file:') {
    try {
      const response = await fetch('./config.json', {cache:'no-store'});
      if (!response.ok) throw Error(response.status);
      POSTCARD = {...defaults, ...await response.json()};
    } catch (error) { console.warn('Используются исходные настройки', error); }
  }
  const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const scenes = $$('.scene');
const steps = $$('.step');
const found = new Set();
const world = $('#world-frame');
const introVisual = $('#intro-visual');
const toast = $('#secret-toast');
const wishStage = $('#wish-stage');
const canvas = $('#spark-canvas');
const ctx = canvas.getContext('2d');
let active = 0, unlocked = 0, transitioning = false, opening = false, launched = false, wishIndex = 0, toastTimer = 0, particles = [], raf = 0, pixelRatio = 1;
$('#names').textContent = POSTCARD.recipients;
document.title = POSTCARD.recipients + ' · С Новым годом!';
$$('.wish-option').forEach((button,i)=>{
  const icon = button.querySelector('span');
  icon.textContent = POSTCARD.wishes[i].symbol;
  button.replaceChildren(icon, ' ' + POSTCARD.wishes[i].label);
});
if (POSTCARD.photo) {
  const img = new Image();
  img.className = 'family';
  img.alt = 'Семейная фотография';
  img.onload = () => $('#greeting-text').before(img);
  img.src = POSTCARD.photo;
}
$('#paper-year').textContent = POSTCARD.year;
$('#footer-year').textContent = POSTCARD.year;
$('.final-note').textContent = `С любовью, из ${Number(POSTCARD.year) - 1} в ${POSTCARD.year}`;
$('.art-caption').replaceChildren(Object.assign(document.createElement('span'), {textContent:'✧'}), document.createTextNode(` Письмо № ${POSTCARD.year} `), Object.assign(document.createElement('span'), {textContent:'✧'}));
$('#greeting-text').replaceChildren(...POSTCARD.paragraphs.map(text => Object.assign(document.createElement('p'), {textContent:text})));
$('#signature').textContent = POSTCARD.signature;
function updateProgress(){
  $('#chapter-number').textContent = `${String(active+1).padStart(2,'0')} / 04`;
  steps.forEach((step,index)=>{
    step.disabled = index > unlocked || transitioning;
    step.classList.toggle('current',index === active);
    step.classList.toggle('visited',index < unlocked && index !== active);
    if(index === active) step.setAttribute('aria-current','step'); else step.removeAttribute('aria-current');
  });
}
function showScene(index, {instant=false}={}){
  if(index === active || index < 0 || index >= scenes.length || transitioning) return;
  transitioning = true;
  updateProgress();
  hideToast();
  const previous = scenes[active];
  previous.classList.add('leaving');
  const change = ()=>{
    previous.hidden = true;
    previous.classList.remove('active','leaving');
    active = index;
    unlocked = Math.max(unlocked,index);
    const next = scenes[index];
    next.hidden = false;
    next.classList.add('active');
    if(index !== 0){introVisual.classList.remove('opening');opening=false;$('#open-letter').disabled=false;$('#seal-touch').disabled=false;}
    transitioning = false;
    updateProgress();
    window.scrollTo({top:0,behavior:'auto'});
    const heading = $('h1,h2',next);
    heading.focus({preventScroll:true});
  };
  if(instant || reduced.matches) change(); else window.setTimeout(change,340);
}
function openLetter(){
  if(active !== 0 || opening || transitioning) return;
  opening=true;
  introVisual.classList.add('opening');
  $('#open-letter').disabled=true;
  $('#seal-touch').disabled=true;
  const rect=$('#seal-touch').getBoundingClientRect();
  makeSparks(rect.left+rect.width/2,rect.top+rect.height/2,48,0.8);
  window.setTimeout(()=>{showScene(1);},reduced.matches?0:850);
}
$('#open-letter').addEventListener('click',openLetter);
$('#seal-touch').addEventListener('click',openLetter);
$('#brand').addEventListener('click',()=>{if(!opening)showScene(0)});
$$('[data-go]').forEach(button=>button.addEventListener('click',()=>{if(!opening)showScene(Number(button.dataset.go))}));
function hideToast(){toast.classList.remove('show');window.clearTimeout(toastTimer);}
$('#close-toast').addEventListener('click',hideToast);
function updateDiscoveries(){
  $('#discovery-count').textContent=found.size === 5?'Все 5 чудес найдены!':`Найдено ${found.size} из 5 чудес`;
  $$('.discovery-dots i').forEach((dot,index)=>dot.classList.toggle('found',index<found.size));
}
function discover(button){
  const secret=button.dataset.secret;
  const data=POSTCARD.secrets[secret];
  if(!data)return;
  found.add(secret);
  button.classList.add('found');button.firstElementChild.textContent='✓';
  button.setAttribute('aria-pressed','true');
  if(secret==='cat'||secret==='gift'||secret==='tea'){
    world.classList.remove(`${secret}-on`);
    void world.offsetWidth;
  }
  world.classList.add(`${secret}-on`);
  $('#world-hint').classList.add('dismissed');
  updateDiscoveries();
  $('#secret-title').textContent=data.title;
  $('#secret-message').textContent=data.message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer=window.setTimeout(hideToast,6500);
  const rect=button.getBoundingClientRect();
  makeSparks(rect.left+rect.width/2,rect.top+rect.height/2,secret==='tree'?34:22,.45);
  if(found.size===5 && !world.classList.contains('all-found')){
    world.classList.add('all-found');
    const r=world.getBoundingClientRect();
    makeSparks(r.left+r.width/2,r.top+r.height/2,55,.85);
  }
}
$$('.hotspot').forEach(button=>{button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>discover(button))});
function chooseWish(index){
  if(launched)return;
  wishIndex=index;
  const data=POSTCARD.wishes[index];
  $$('.wish-option').forEach((button,i)=>{button.classList.toggle('selected',i===index);button.setAttribute('aria-pressed',String(i===index));});
  $('#wish-symbol').textContent=data.symbol;
  $('#wish-caption').textContent=data.caption;
  wishStage.dataset.wish=String(index);
}
$$('.wish-option').forEach(button=>button.addEventListener('click',()=>chooseWish(Number(button.dataset.wish))));
function releaseWish(){
  if(launched)return;
  launched=true;
  $('#launch-wish').disabled=true;
  $$('.wish-option').forEach(button=>button.disabled=true);
  wishStage.classList.add('launched');
  $('.wish-result p').textContent='Пусть сбудется.';
  $('#final-title').innerHTML='Чудо <em>рядом.</em>';
  $('#final-description').textContent=POSTCARD.wishes[wishIndex].result+' С Новым годом!';
  $('#launch-wish').classList.add('hidden');
  $('#replay').classList.remove('hidden');
  $('#replay').focus({preventScroll:true});
  if(!reduced.matches){
    const nodes=Array.from({length:30},(_,i)=>{
      const particle=document.createElement('i');
      const angle=i/30*Math.PI*2+Math.random()*.2;
      const radius=60+Math.random()*125;
      particle.style.setProperty('--x',`${Math.cos(angle)*radius}px`);
      particle.style.setProperty('--y',`${Math.sin(angle)*radius-45}px`);
      particle.style.setProperty('--size',`${2+Math.random()*4}px`);
      particle.style.setProperty('--delay',`${Math.random()*.25}s`);
      return particle;
    });
    $('#wish-particles').replaceChildren(...nodes);
    const r=wishStage.getBoundingClientRect();
    makeSparks(r.left+r.width/2,r.top+r.height/2,75,1.25);
  }
}
$('#launch-wish').addEventListener('click',releaseWish);
function resetExperience(){
  if(transitioning)return;
  hideToast();
  found.clear();
  world.className='world-frame';
  $$('.hotspot').forEach(button=>{button.classList.remove('found');button.firstElementChild.textContent='✦';button.setAttribute('aria-pressed','false')});
  $('#world-hint').classList.remove('dismissed');
  updateDiscoveries();
  launched=false;
  wishStage.classList.remove('launched');
  $('#wish-particles').replaceChildren();
  $('#launch-wish').disabled=false;
  $('#launch-wish').classList.remove('hidden');
  $('#replay').classList.add('hidden');
  $$('.wish-option').forEach(button=>button.disabled=false);
  $('#final-title').innerHTML='Загадайте<br><em>желание.</em>';
  $('#final-description').textContent='Выберите желание и зажгите свою новогоднюю звезду. Я тоже загадаю одно — почаще быть рядом с вами.';
  chooseWish(0);
  unlocked=0;
  particles=[];
  if(ctx){ctx.clearRect(0,0,window.innerWidth,window.innerHeight)}
  showScene(0);
}
$('#replay').addEventListener('click',resetExperience);
introVisual.addEventListener('pointermove',event=>{
  if(event.pointerType !== 'mouse' || reduced.matches || opening)return;
  const r=introVisual.getBoundingClientRect();
  introVisual.style.setProperty('--parallax-x',`${(event.clientX-r.left-r.width/2)*.025}px`);
  introVisual.style.setProperty('--parallax-y',`${(event.clientY-r.top-r.height/2)*.025}px`);
});
introVisual.addEventListener('pointerleave',()=>{introVisual.style.setProperty('--parallax-x','0px');introVisual.style.setProperty('--parallax-y','0px')});
function resizeCanvas(){
  if(!ctx)return;
  pixelRatio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(window.innerWidth*pixelRatio);
  canvas.height=Math.round(window.innerHeight*pixelRatio);
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
}
resizeCanvas();
window.addEventListener('resize',resizeCanvas,{passive:true});
function makeSparks(x,y,count=25,power=1){
  if(reduced.matches||!ctx)return;
  const colors=['#ffe8a1','#fff4d0','#bedfc7','#efbfa4','#f9f5e4'];
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2,speed=(1+Math.random()*4.5)*power;
    particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-1.4*power,size:1+Math.random()*2.2,life:1,decay:.012+Math.random()*.012,color:colors[i%colors.length],spin:Math.random()*6.28});
  }
  if(particles.length>180)particles=particles.slice(-180);
  if(!raf)raf=requestAnimationFrame(drawSparks);
}
let lastFrame=0;
function drawSparks(time){
  const dt=lastFrame?Math.min((time-lastFrame)/16.67,2):1;
  lastFrame=time;
  ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
  particles=particles.filter(p=>p.life>0);
  particles.forEach(p=>{
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.042*dt;p.vx*=Math.pow(.985,dt);p.life-=p.decay*dt;p.spin+=.03*dt;
    ctx.save();ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.translate(p.x,p.y);ctx.rotate(p.spin);
    ctx.beginPath();ctx.moveTo(0,-p.size*1.7);ctx.lineTo(p.size*.55,0);ctx.lineTo(0,p.size*1.7);ctx.lineTo(-p.size*.55,0);ctx.closePath();ctx.fill();ctx.restore();
  });
  if(particles.length)raf=requestAnimationFrame(drawSparks);else{raf=0;lastFrame=0;ctx.clearRect(0,0,window.innerWidth,window.innerHeight)}
}
updateProgress();
chooseWish(0);

}
start();
