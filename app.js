'use strict';
const $=id=>document.getElementById(id);
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const mobile=$('hamb'), nav=$('nav');
function menu(open){
  nav.classList.toggle('open',open);
  mobile.setAttribute('aria-expanded',String(open));
  mobile.innerHTML=icon(open?'close':'menu');
}
mobile.onclick=()=>menu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes(mobile)&&nav.classList.contains('open'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);mobile.focus()}});
// As imagens ficam ancoradas na janela. A máscara acompanha cada seção.
const hero=$('inicio');
const fitHero=()=>hero.style.setProperty('--photo-height',hero.offsetHeight+'px');
fitHero();
if('ResizeObserver' in window)new ResizeObserver(fitHero).observe(hero);
else window.addEventListener('resize',fitHero);
const sceneList=[...document.querySelectorAll('.scene')];
let slide=0;
function showScene(d){
  slide=(slide+d+sceneList.length)%sceneList.length;
  sceneList.forEach((item,i)=>{item.classList.toggle('active',i===slide);item.setAttribute('aria-hidden',i!==slide)});
  $('current').textContent=String(slide+1).padStart(2,'0');
  document.querySelector('.track i').style.transform='translateX('+100*slide+'%)';
}
showScene(0);
$('heroBack').onclick=()=>showScene(-1);
$('heroFwd').onclick=()=>showScene(1);
function swipe(el,fn){
  let x,y;
  el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  el.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>55&&Math.abs(dy)<Math.abs(dx)/2)fn(dx<0?1:-1);
  },{passive:true});
}
swipe($('inicio'),showScene);
document.querySelectorAll('.amenMenu button').forEach(btn=>btn.onclick=()=>{
  document.querySelectorAll('.amenMenu button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
  $('amenImg').src='img/'+btn.dataset.img+'.webp';
  $('amenImg').alt=btn.textContent+' do Landscape';
});
for(const dlg of document.querySelectorAll('dialog')){
  dlg.querySelector('[data-close]').onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{
    if(e.target!==dlg)return;
    const b=dlg.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close();
  });
}
// Datas civis de Fortaleza, sem conversão pelo fuso de quem visita.
const day=86400000;
const today=()=>{
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const v=Object.fromEntries(p.map(part=>[part.type,part.value]));
  return Date.UTC(+v.year,+v.month-1,+v.day);
};
const iso=t=>t?new Date(t).toISOString().slice(0,10):'';
const format=(t,full=false)=>t?new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',day:'2-digit',month:full?'long':'short',year:'numeric'}).format(t).replaceAll(' de ',' ').replace('.',''):'Escolher data';
const monthOf=t=>{const d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)};
const shift=(t,n)=>{const d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)};
const cal=$('calendar');
const unitName=document.body.dataset.unit || '';
const standardAction=$('search').getAttribute('action');
const params=new URLSearchParams(location.search);
function parseDate(text){
  if(!text||!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const t=Date.parse(text+'T00:00:00Z');
  return Number.isFinite(t)&&iso(t)===text?t:null;
}
let arrival=parseDate(params.get('from')),departure=parseDate(params.get('to'));
if(!arrival || arrival<today() || !departure || departure<=arrival) arrival=departure=null;
let people=Number(params.get('persons'));
if(!Number.isInteger(people)||people<1||people>12)people=2;
const localLinks=Array.from(document.querySelectorAll('[data-local]'),a=>{
  const [page,section]=a.getAttribute('href').split('#');
  return {a,page,hash:section?'#'+section:''};
});
let start,end,month,pickingEnd;
const guestLabel=()=>people+(people===1?' pessoa':' pessoas');
function whatsapp(name){
  if(name&&people>6){
    return 'https://wa.me/5585988577000?text='+encodeURIComponent('Olá! Vi o Landscape '+name+'. Para um grupo de '+people+' pessoas'+(arrival&&departure?' de '+format(arrival)+' a '+format(departure):'')+', é possível combinar apartamentos?');
  }
  let msg='Olá! Gostaria de consultar a disponibilidade '+(name?'do Landscape '+name:'dos apartamentos do Landscape em Fortaleza');
  if(arrival&&departure)msg+=' de '+format(arrival)+' a '+format(departure)+' para '+guestLabel();
  else if(name||people!==2)msg+=' para '+guestLabel();
  return 'https://wa.me/5585988577000?text='+encodeURIComponent(msg+'. Poderiam me informar os valores?');
}
function updateSearch(){
  $('from').value=iso(arrival);$('to').value=iso(departure);
  $('enter').textContent=format(arrival);$('leave').textContent=format(departure);
  $('persons').value=people;$('total').textContent=guestLabel();
  $('minus').disabled=people===1;$('plus').disabled=people===12;
  document.querySelectorAll('[data-contact]').forEach(a=>a.href=whatsapp(unitName));
  // Os parâmetros preservam a consulta entre os arquivos, inclusive sem servidor.
  const query=new URLSearchParams();
  if(arrival&&departure){query.set('from',iso(arrival));query.set('to',iso(departure))}
  if(arrival||people!==2)query.set('persons',String(people));
  const suffix=query.toString();
  localLinks.forEach(({a,page,hash})=>a.setAttribute('href',page+(suffix?'?'+suffix:'')+hash));
  if(unitName){
    const group=people>6;
    $('capacity').hidden=!group;
    $('checkLabel').textContent=group?'Outros imóveis':'Ver disponibilidade';
    $('search').action=group?'https://www.beiramarlandscape.com.br/pt/search':standardAction;
    let city=$('search').querySelector('[name="cities[]"]');
    if(group&&!city){
      city=document.createElement('input');city.type='hidden';city.name='cities[]';city.value='Fortaleza';$('search').append(city);
    }else if(!group&&city)city.remove();
    $('datesText').textContent=arrival&&departure?format(arrival)+' a '+format(departure)+' · '+guestLabel():'Consulte o valor para o período da sua viagem.';
  }
}
$('minus').onclick=()=>{people=Math.max(1,people-1);updateSearch()};
$('plus').onclick=()=>{people=Math.min(12,people+1);updateSearch()};
function draw(){
  const now=today();
  $('startTab').classList.toggle('active',!pickingEnd);$('endTab').classList.toggle('active',pickingEnd);
  $('startTab').querySelector('strong').textContent=format(start);
  $('endTab').querySelector('strong').textContent=format(end);
  $('monthName').textContent=new Date(month).toLocaleDateString('pt-BR',{year:'numeric',month:'long',timeZone:'UTC'});
  $('prevMonth').disabled=month<=monthOf(now);
  $('days').replaceChildren();
  for(let k=0;k<new Date(month).getUTCDay();k++)$('days').append(document.createElement('span'));
  const stop=shift(month,1);
  for(let t=month;t<stop;t+=day){
    const b=document.createElement('button');
    b.textContent=new Date(t).getUTCDate();
    b.disabled=t<now;
    b.setAttribute('aria-label',format(t,true));
    b.setAttribute('aria-pressed',String(t===start||t===end));
    if(t===start||t===end)b.className='chosen';
    else if(start&&end&&t>start&&t<end)b.className='range';
    b.onclick=()=>{
      if(!pickingEnd||!start||t<=start){start=t;end=null;pickingEnd=true}
      else {end=t;pickingEnd=false}
      draw();
      $('days').querySelector('[aria-label="'+format(t,true)+'"]')?.focus({preventScroll:true});
    };
    $('days').append(b);
  }
  const nights=(end-start)/day;
  $('apply').disabled=!start||!end;
  $('dateHint').textContent=end?nights+(nights===1?' noite':' noites')+' · '+guestLabel():(start&&pickingEnd?'Escolha a data de saída.':'Escolha a data de entrada.');
}
function openDates(checkout=false){
  start=arrival>=today()?arrival:null;end=start?departure:null;
  pickingEnd=checkout&&!!start;month=monthOf((pickingEnd?end:null)||start||today());
  draw();cal.showModal();
}
$('in').onclick=()=>openDates();$('out').onclick=()=>openDates(true);
$('startTab').onclick=()=>{pickingEnd=false;month=monthOf(start||today());draw()};
$('endTab').onclick=()=>{pickingEnd=!!start;month=monthOf(end||start||today());draw()};
$('prevMonth').onclick=()=>{month=shift(month,-1);draw()};
$('nextMonth').onclick=()=>{month=shift(month,1);draw()};
$('apply').onclick=()=>{if(start&&end>start){arrival=start;departure=end;updateSearch();cal.close()}};
$('clear').onclick=()=>{arrival=departure=start=end=null;month=monthOf(today());pickingEnd=false;draw();updateSearch()};
$('search').addEventListener('submit',e=>{
  if(!arrival||arrival<today()||!departure||departure<=arrival){e.preventDefault();openDates(!!arrival)}
});
updateSearch();

// Galeria nativa. A imagem inteira cabe no visor, sem precisar de conexão.
const gallery=$('gallery');
const photos=Array.from(document.querySelectorAll('[data-picture]'),el=>({
  src:el.dataset.picture,caption:el.dataset.caption
}));
let photo=0;
const thumbs=document.createElement('div');
thumbs.className='thumb-list';
thumbs.setAttribute('role','group');
thumbs.setAttribute('aria-label','Miniaturas das fotos');
gallery.append(thumbs);
const thumbnailButtons=photos.map((data,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label','Ver foto '+(i+1)+' de '+photos.length+' — '+data.caption);
  const image=new Image();
  image.loading='lazy';
  image.alt='';
  image.src=data.src;
  button.append(image);
  button.onclick=()=>{photo=i;showPhoto(0)};
  thumbs.append(button);
  return button;
});
function centerThumbnail(){
  const btn=thumbnailButtons[photo];
  thumbs.scrollLeft=btn.offsetLeft-thumbs.offsetLeft-(thumbs.clientWidth-btn.offsetWidth)/2;
}

function showPhoto(delta){
  photo=(photo+delta+photos.length)%photos.length;
  const current=photos[photo];
  gallery.style.setProperty('--shadow-image','url("'+current.src+'")');
  thumbnailButtons.forEach((item,i)=>item.setAttribute('aria-current',String(i===photo)));
  requestAnimationFrame(centerThumbnail);
  $('large').src=current.src;
  $('large').alt=current.caption+(unitName?' do Landscape '+unitName:' do condomínio');
  $('imageLabel').textContent=current.caption;
  $('photoIndex').textContent=(photo+1)+' / '+photos.length;
}
function openGallery(index){
  photo=index>=0&&index<photos.length?index:0;
  showPhoto(0);
  gallery.showModal();
}
document.querySelectorAll('[data-open]').forEach(btn=>{
  btn.onclick=()=>openGallery(Number(btn.dataset.open));
});
const heroPhotos=document.querySelector('[data-show-slide]');
if(heroPhotos)heroPhotos.onclick=()=>{
  const src=sceneList[slide].getAttribute('src');
  openGallery(photos.findIndex(p=>p.src===src));
};
if($('seeAmen'))$('seeAmen').onclick=()=>openGallery(photos.findIndex(p=>p.src===$('amenImg').getAttribute('src')));
$('prevImage').onclick=()=>showPhoto(-1);
$('nextImage').onclick=()=>showPhoto(1);
gallery.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')showPhoto(-1);
  if(e.key==='ArrowRight')showPhoto(1);
});
swipe(gallery.querySelector('.viewer'),showPhoto);
