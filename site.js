// Copyright © 2026 Nankong. 保留所有权利
'use strict';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const menu=$('#menu'),links=$$('#links a'),pages=links.map(a=>$(a.hash)),vr=$('#pano'),model=$('#orbit'),viewer=$('#viewer'),wechat=$('#wechat'),film=$('#film'),theater=$('#theater'),fullCompare=$('#fullCompare');
const collapse=()=>menu.setAttribute('aria-expanded','false');
menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!menu.contains(e.target))collapse()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(menu.getAttribute('aria-expanded')==='true'){collapse();menu.focus()}
  else if(vr.classList.contains('expanded')){vr.classList.remove('expanded');vr.classList.remove('clean');updateFull()}
  else if(vr.classList.contains('clean'))vr.classList.remove('clean');
 }
});
let queued=false,turning=false,scrollEnd;
function activePage(){
 const idx=Math.max(0,pages.findLastIndex(p=>p.getBoundingClientRect().top<innerHeight*.37));
 links.forEach((link,i)=>i===idx?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
 document.body.classList.toggle('opening',idx===0);queued=false;
}
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(activePage)}},{passive:true});
addEventListener('resize',activePage);activePage();
addEventListener('wheel',e=>{
 if(e.ctrlKey||e.defaultPrevented||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||document.fullscreenElement||$('.expanded,dialog[open]')||e.target.closest('#links,input,details[open]'))return;
 const idx=pages.findLastIndex(p=>p.getBoundingClientRect().top<=1);
 if(idx<0)return;
 const {top,bottom}=pages[idx].getBoundingClientRect();
 if(!turning&&(e.deltaY>0?bottom>innerHeight+1:top< -1))return;
 e.preventDefault();clearTimeout(scrollEnd);scrollEnd=setTimeout(()=>turning=false,450);
 if(turning||Math.abs(e.deltaY)<3)return;
 const dst=pages[idx+Math.sign(e.deltaY)];
 if(dst){turning=true;dst.scrollIntoView({block:e.deltaY<0?'end':'start'})}
},{passive:false});
function closeDialog(d){if(document.fullscreenElement&&d.contains(document.fullscreenElement))document.exitFullscreen().catch(()=>{});
 d.close()}
let slowPlayer=0;
function play(){
 if(!theater.open)theater.showModal();
 const err=$('p',theater);err.hidden=true;
 clearTimeout(slowPlayer);film.replaceChildren();
 if(!navigator.onLine){err.hidden=false;return}
 const frame=document.createElement('iframe');
 frame.title='天问研究所 · 法罗群岛宣传片';
 frame.setAttribute('allow','autoplay; fullscreen; picture-in-picture');
 frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.src='https://player.bilibili.com/player.html?bvid=BV1Xz2cztEG4&page=1&high_quality=1&danmaku=0&autoplay=1';
 slowPlayer=setTimeout(()=>{if(frame.isConnected)err.hidden=false},13000);
 frame.onload=()=>{clearTimeout(slowPlayer);if(frame.isConnected)err.hidden=true};
 frame.onerror=()=>{clearTimeout(slowPlayer);err.hidden=false};
 film.append(frame);
}
$('#play').onclick=$('#screen').onclick=$('#retryFilm').onclick=play;
function stopFilm(){clearTimeout(slowPlayer);film.replaceChildren()}
theater.onclose=stopFilm;
$('button.close',theater).onclick=()=>{stopFilm();closeDialog(theater)};
theater.oncancel=stopFilm;
document.addEventListener('fullscreenchange',()=>{updateFull();if(!document.fullscreenElement)vr.classList.remove('clean')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&theater.open){stopFilm();theater.close()}});

// The divider acts only on visibility. Both layers keep the same layout throughout the drag.
const art=$('.compareArt'),cut=$('#cut'),box=$('.compareBox'),modes=$$('.compareTools button[data-mode]');
function setCut(n){
 cut.value=Math.round(Math.min(100,Math.max(0,n)));
 art.style.setProperty('--cut',cut.value+'%');
 cut.setAttribute('aria-valuetext','实景 '+cut.value+'%');
 if(['x','y'].includes(art.dataset.mode)){
  $('.left',art).hidden=cut.value<18;$('.right',art).hidden=cut.value>82;
 }
}
function choose(m){
 art.dataset.mode=m;
 for(const b of modes)b.setAttribute('aria-pressed',b.dataset.mode===m);
 cut.setAttribute('aria-orientation',m==='y'?'vertical':'horizontal');
 $('.left',art).hidden=$('.right',art).hidden=false;setCut(50);
}
modes.forEach(b=>b.onclick=()=>choose(b.dataset.mode));
cut.oninput=()=>setCut(+cut.value);
function slide(e){
 const r=art.getBoundingClientRect();
 setCut(100*(art.dataset.mode==='y'?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width));
}
cut.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 e.preventDefault();cut.focus({preventScroll:true});cut.setPointerCapture(e.pointerId);slide(e);
};
cut.onpointermove=e=>{if(cut.hasPointerCapture(e.pointerId))slide(e)};
cut.onpointerup=e=>{if(cut.hasPointerCapture(e.pointerId)){slide(e);cut.releasePointerCapture(e.pointerId)}};
art.ondblclick=()=>setCut(50);
cut.onkeydown=e=>{
 const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1,Home:-100,End:100}[e.key];
 if(d!==undefined){e.preventDefault();setCut(+cut.value+d)}
};
setCut(50);
const enlarge=$('#enlarge');
enlarge.onclick=()=>{
 if(fullCompare.open){fullCompare.close();return}
 fullCompare.append(box);enlarge.textContent='退出放大　×';fullCompare.showModal();
};
$('.close',fullCompare).onclick=()=>fullCompare.close();
fullCompare.onclose=()=>{$('#compare .split').prepend(box);enlarge.textContent='放大对比　⤢';enlarge.focus({preventScroll:true})};

const sites=[
 {key:'gate',dir:'01',name:'Drangarnir',label:'海蚀拱',title:'海蚀拱',area:'Vágar',angle:11,tilt:27,interval:2},
 {key:'falls',dir:'07',name:'Skarðsáfossur',label:'细瀑',title:'海湾细瀑',area:'Vágar',angle:-65,tilt:30,interval:5},
 {key:'peaks',dir:'05',name:'Tindhólmur',label:'五峰岛',title:'五峰岛',area:'Vágar',angle:93,tilt:31,interval:10},
 {key:'village',dir:'03',name:'Tjørnuvík',label:'黑沙湾',title:'黑沙湾村落',area:'Streymoy',angle:94,tilt:37,interval:5}
];
const icons={in:'M5 12H19M12 5V19',out:'M5 12H19',home:'M3 10L12 3 21 10M5 9V20H10V14H14V20H19V9',full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',exit:'M9 3V9H3M21 9H15V3M15 21V15H21M3 15H9V21'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
function updateFull(){
 for(const stage of [vr,model]){
  const on=document.fullscreenElement===stage||stage.classList.contains('expanded');
  const b=$('[data-act=full]',stage);if(!b)continue;
  b.title=stage.classList.contains('expanded')?'退出沉浸模式':on?'退出全屏':'全屏';b.setAttribute('aria-label',b.title);b.innerHTML=icon(on?'exit':'full');
 }
}
let engine,serial=0,currentVR=panoramas[0],visible=false,sphere,panJob=0;
function fallback(stage,site){
 const el=document.createElement('img');el.alt=site.name+' · 存档静帧';el.src=site.dir?'model/'+site.dir+'/c00.webp':'media/'+site.photo;el.className='still';
 $('.mount',stage).replaceChildren(el);
}
function titleFor(stage,site,sub){
 stage.dataset.state='loading';stage.dataset.site=site.key;stage.classList.remove('clean');
 $('h2',stage).textContent=site.name;$('.where',stage).textContent=site.title+'　·　'+sub;
 for(const b of $$('.places button',stage))b.setAttribute('aria-pressed',b.dataset.place===site.key);
 stage.querySelector('.load')?.remove();
 const wait=document.createElement('div');wait.className='load';wait.setAttribute('role','status');stage.append(wait);
 if(stage.dataset.resume!==site.key||!stage.querySelector('canvas'))fallback(stage,site);return wait;
}
function loadError(stage,wait,site){
 stage.dataset.state='error';
 wait.textContent=stage===vr?'暂时显示静帧。请检查网络或 WebGL 2 支持。':'该视角暂时无法载入。';
 const retry=document.createElement('button');retry.textContent='重试';retry.onclick=()=>openLandscape(stage,site);wait.append(retry);
}
vr.addEventListener('spherefailed',()=>{
 ++panJob;delete vr.dataset.resume;sphere?.dispose();sphere=null;
 loadError(vr,titleFor(vr,currentVR,'静帧'),currentVR);
});
async function openLandscape(stage,site){
 if(stage===vr){
  const job=++panJob;if(currentVR!==site)delete vr.dataset.resume;currentVR=site;
  const wait=titleFor(stage,site,'三维重建');wait.textContent='正在载入全景…';
  try{
   sphere??=createPanorama(vr);
   const width=await sphere.show(site,n=>{
    wait.classList.add('tileProgress');wait.textContent='高清细节　'+n+' / 8';
    $('.where',stage).textContent=site.title+'　·　环视中';
   });
   if(job!==panJob)return;
   $('.where',vr).textContent=site.title+'　·　'+(width===12288?'12K':'6K')+' · '+site.revision;
   stage.dataset.state='ready';wait.remove();
  }catch(error){
   if(job!==panJob)return;
   if(stage.dataset.resume===site.key&&stage.querySelector('canvas')){
    stage.dataset.state='partial';wait.classList.remove('tileProgress');wait.classList.add('partial');
    wait.textContent='可继续环视，部分高清细节未载入。';
    const b=document.createElement('button');b.textContent='重试';b.onclick=()=>openLandscape(stage,site);wait.append(b);
   }else{sphere?.dispose();sphere=null;loadError(stage,wait,site)}
  }
  return;
 }
 const job=++serial;
 const wait=titleFor(stage,site,site.area);wait.textContent='正在载入模型…';
 try{
  engine??=createTable(model);
  await engine.mount(site);
  if(job!==serial)return;
  stage.dataset.state='ready';wait.remove();
 }catch(error){
  if(job!==serial)return;
  loadError(stage,wait,site);
 }
}
for(const stage of [vr,model]){
 const modal=stage===model;
 for(const site of (modal?sites:panoramas)){
  const b=document.createElement('button');b.dataset.place=site.key;b.textContent=site.label;b.title=site.name;
  b.onclick=()=>modal?goModel(site,true):openLandscape(vr,site);
  $('.places',stage).append(b);
 }
 for(const [k,label] of Object.entries({in:'放大',out:'缩小',home:'复位',full:'全屏'})){
  const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);b.dataset.act=k;b.innerHTML=icon(k);
  b.onclick=async()=>{
   if(k==='full'){
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(stage.classList.contains('expanded'))stage.classList.remove('expanded');
    else try{await stage.requestFullscreen()}catch{stage.classList.add('expanded')}
    updateFull();return;
   }
   if(stage.dataset.state!=='ready'&&(modal||!stage.querySelector('canvas')))return;
   const wire=(modal?engine:sphere).run(k);if(modal)$('[data-wire]').setAttribute('aria-pressed',wire);
  };

  $('.ctl',stage).append(b);
 }
}
for(const b of $$('[data-lens]'))b.onclick=()=>sphere?.run(b.dataset.lens);
$('[data-wire]').onclick=e=>{if(model.dataset.state==='ready')e.currentTarget.setAttribute('aria-pressed',engine.run('wire'))};
$('[data-top]').onclick=()=>{if(model.dataset.state==='ready')engine.run('top')};
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;
 if(visible&&!viewer.open&&!vr.dataset.state)openLandscape(vr,currentVR);
},{rootMargin:'0px 0px 0px'}).observe(vr);
function goModel(site,replace){
 history[replace?'replaceState':'pushState']({fromModels:replace?history.state?.fromModels:true},'','#view-'+site.key);
 route();
}
for(const site of sites){
 const a=document.createElement('a');a.className='card';a.href='#view-'+site.key;
 a.innerHTML='<figure><img alt="" loading="lazy" src="model/'+site.dir+'/c00.webp"><b>360°　↗</b></figure><small>'+site.name+'</small><h3>'+site.title+'<span>↗</span></h3>';
 a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();goModel(site,false)}};
 $('#cards').append(a);
}
const instant=el=>el.scrollIntoView({block:'start',behavior:'instant'});
function route(){
 const site=sites.find(s=>location.hash==='#view-'+s.key);
 if(site){
  if(!viewer.open){instant($('#models'));viewer.showModal()}
  if(model.dataset.site!==site.key||!$('.mount canvas',model))openLandscape(model,site);
 }else if(viewer.open){
  ++serial;engine?.clear();model.classList.remove('expanded');updateFull();closeDialog(viewer);model.dataset.state='idle';$('.mount',model).replaceChildren();
  if(visible&&!$('.mount canvas',vr)&&!vr.dataset.state)openLandscape(vr,currentVR);
  if(!location.hash||location.hash==='#models')instant($('#models'));
 }
 if(location.hash==='#contact'&&!wechat.open){
  instant($('#contact-info'));
  $('img',wechat).src='media/wechat.png';wechat.showModal();
 }else if(location.hash!=='#contact'&&wechat.open)wechat.close();
}
function exitModel(){
 if(history.state?.fromModels)history.back();
 else{history.replaceState(null,'','#models');route()}
}
$('.close',viewer).onclick=exitModel;
viewer.oncancel=e=>{e.preventDefault();if(model.classList.contains('expanded')){model.classList.remove('expanded');updateFull()}else exitModel()};
$('[data-contact]').onclick=()=>{
 history.replaceState(null,'','#contact');route()
};
$('.close',wechat).onclick=()=>wechat.close();
wechat.onclick=e=>{
 const r=wechat.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)wechat.close()
};
wechat.onclose=()=>{if(location.hash==='#contact'){history.replaceState(null,'','#contact-info');instant($('#contact-info'))}};
addEventListener('hashchange',route);route();
$('.next').addEventListener('click',async e=>{
 if(document.fullscreenElement||vr.classList.contains('expanded')){
  e.preventDefault();if(document.fullscreenElement)await document.exitFullscreen();
  vr.classList.remove('expanded');updateFull();location.hash='compare';instant($('#compare'));
 }
});
$('#rights details').ontoggle=e=>{if(e.target.open)requestAnimationFrame(()=>e.target.scrollIntoView({block:'end'}))};

const revealFooter=new IntersectionObserver(([e])=>{if(e.isIntersecting){
 e.target.classList.add('illustrated');revealFooter.disconnect()
}},{rootMargin:'240px'});
revealFooter.observe(document.querySelector('footer'));

const revealPair=new IntersectionObserver(([e])=>{if(e.isIntersecting){
 for(const im of e.target.querySelectorAll('[data-file]'))im.src=im.dataset.file;
 revealPair.disconnect()
}},{rootMargin:'580px'});
revealPair.observe(document.getElementById('compare'));
