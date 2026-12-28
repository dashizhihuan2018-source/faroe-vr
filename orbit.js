// Copyright © 2026 Nankong. 保留所有权利
// Independent orthographic views of a single 3D scene, cut and shaded before publication.
'use strict';
function createTable(stage){
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:false});
 const clamp=(x,l,u)=>Math.min(Math.max(x,l),u);
 const pointer=new Map(),pool=new Map(),pending=new Map();
 const tau=2*Math.PI,mod=n=>((n%36)+36)%36;
 let scene,index=0,rotation=0,top=false,contour=false,zoom=1,last=0,picture=null,x=0,y=0,size=0,token=0,timer=0,raf=0,requestSerial=0;
 const topBtn=stage.querySelector('[data-top]'),lines=stage.querySelector('[data-wire]'),compass=stage.querySelector('.azimuth'),tip=stage.querySelector('.hint');
 const name=i=>'model/'+scene.dir+'/'+(contour?'w':'c')+String(i).padStart(2,'0')+'.webp';
 canvas.tabIndex=0;canvas.setAttribute('role','application');
 function asset(src){
  if(pool.has(src)){const im=pool.get(src);pool.delete(src);pool.set(src,im);return Promise.resolve(im)}
  if(pending.has(src))return pending.get(src);
  const img=new Image();img.decoding='async';
  const p=new Promise((resolve,reject)=>{
   img.onerror=()=>reject(Error('模型视图暂时无法加载'));
   img.onload=()=>{pool.set(src,img);while(pool.size>12)pool.delete(pool.keys().next().value);resolve(img)};
   img.src=src;
  }).finally(()=>pending.delete(src));
  pending.set(src,p);return p;
 }
 function draw(){
  raf=0;if(!picture||!canvas.isConnected)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio||1,3,3890/Math.max(w,h)),W=Math.round(w*ratio),H=Math.round(h*ratio);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  size=Math.min(w*1.14,h*1.395);
  const overlay=h<520?0:Math.min(28,h*.028);
  const sw=size*zoom,sh=sw*11/15;
  const mx=Math.max(0,(sw-w)/2),my=Math.max(0,(sh-h)/2);
  x=clamp(x,-mx,mx);y=clamp(y,-my,my);
  const ox=(w-sw)/2+x,oy=(h-sh)/2+y+overlay;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.fillStyle='#101f20';ctx.fillRect(0,0,w,h);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(picture,ox,oy,sw,sh);
  // Extend only the plain studio backdrop beyond the rectangular field.
  if(ox>0)ctx.drawImage(picture,0,0,1,picture.height,0,oy,ox+1,sh);
  if(ox+sw<w)ctx.drawImage(picture,picture.width-1,0,1,picture.height,ox+sw-1,oy,w-ox-sw+1,sh);
  if(oy>0)ctx.drawImage(picture,0,0,picture.width,1,ox,0,sw,oy+1);
  if(oy+sh<h)ctx.drawImage(picture,0,picture.height-1,picture.width,1,ox,oy+sh-1,sw,h-oy-sh+1);
  const theta=last===36?0:mod(last)*tau/36, tilt=last===36?-Math.PI/2:-scene.tilt*Math.PI/180;
  const azimuth=last===36?'北 ↑':String((90-scene.angle-last*10+720)%360).padStart(3,'0')+'°';
  canvas.dataset.pose=JSON.stringify([scene.key,'object',last,Number(x.toFixed(2)),Number(y.toFixed(2)),theta,tilt,1/zoom,W,H,contour]);
  compass.textContent=azimuth+'　·　'+(contour?'等高距 '+scene.interval+' m':'自然色')+'　·　'+zoom.toFixed(1)+'×';
  lines.setAttribute('aria-pressed',String(contour));topBtn.setAttribute('aria-pressed',String(last===36));
  tip.textContent=zoom>1.02?'拖动平移 · 双击复位':last===36?'正北向上 · 退出俯视可旋转':'横拖旋转 · 滚轮或双指缩放';
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
 function warm(i){
  if(!scene||top||!canvas.isConnected||navigator.connection?.saveData)return;
  for(const d of [1,-1,2,-2])asset(name(mod(i+d))).catch(()=>{});
 }
 const observer=new ResizeObserver(schedule);
 async function show(){
  const run=++requestSerial,task=token,next=top?36:index,src=name(next);
  clearTimeout(timer);
  try{
   const im=await asset(src);
   if(run!==requestSerial||task!==token)return;
   picture=im;last=next;draw();canvas.removeAttribute('aria-busy');
   stage.querySelector('.modelFailure')?.remove();
   timer=setTimeout(()=>warm(next),145);
  }catch(error){
   if(run!==requestSerial||task!==token)return;
   if(!picture)throw error;
   const e=document.createElement('div');e.className='load modelFailure';e.setAttribute('role','alert');
   e.textContent='此视角暂未加载，保留上一视角。';
   const retry=document.createElement('button');retry.textContent='重试';retry.onclick=()=>show();
   stage.querySelector('.modelFailure')?.remove();e.append(retry);stage.append(e)
  }
 }
 function turn(value){
  const n=mod(Math.round(value));if(index===n&&!top)return;
  index=n;top=false;show();
 }
 function magnify(r){zoom=clamp(zoom*r,1,3.25);if(zoom===1)x=y=0;schedule()}
 function run(key){
  if(key==='in'||key==='out')magnify(key==='in'?1.24:1/1.24);
  if(key==='wire'){contour=!contour;show()}
  if(key==='top'){top=!top;zoom=1;x=y=0;show()}
  if(key==='home'){zoom=1;index=rotation=x=y=0;top=contour=false;show()}
  if(key==='left'||key==='right'){rotation+=key==='left'?-1:1;turn(rotation)}
  return contour
 }
 const gap=()=>{const [a,b]=pointer.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 let tap=0,start=0,moved=0;
 canvas.onpointerdown=e=>{
  if(e.button!==0||!picture)return;
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});
  start=performance.now();moved=pointer.size===1?0:50;
 };
 canvas.onpointermove=e=>{
  const p=pointer.get(e.pointerId);if(!p)return;
  const d=gap(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  moved+=Math.hypot(dx,dy);
  if(pointer.size>1){if(d>4&&gap()>4)magnify(gap()/d);return}
  if(zoom>1.02&&!e.shiftKey){x+=dx;y+=dy;schedule();return}
  if(top&&Math.abs(dx)<2)return;
  rotation+=dx/Math.max(8,canvas.clientWidth/40);turn(rotation)
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointer.delete(e.pointerId);
 canvas.onpointerup=e=>{
  pointer.delete(e.pointerId);
  if(e.pointerType==='touch'&&moved<6&&performance.now()-start<300){
   if(performance.now()-tap<320)run('home');tap=performance.now();
  }
 };
 canvas.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();magnify(Math.exp(clamp(-e.deltaY*.002,-.4,.4)))},{passive:false});
 canvas.ondblclick=()=>run('home');
 canvas.onkeydown=e=>{
  const action={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'in',ArrowDown:'out',Home:'home','+':'in','=':'in','-':'out',t:'top',w:'wire'}[e.key];
  if(action){e.preventDefault();run(action)}
 };
 function clear(){
  ++token;++requestSerial;clearTimeout(timer);pointer.clear();observer.disconnect();pool.clear();
  stage.querySelector('.modelFailure')?.remove();picture=null;scene=null
 }
 async function mount(site){
  clear();const job=token;scene=site;index=rotation=x=y=0;zoom=1;top=contour=false;
  canvas.setAttribute('aria-label',site.title+'。左右键旋转，上下键缩放，T 俯视，W 等高线，Home 复位。');
  canvas.setAttribute('aria-busy','true');await show();
  if(job!==token||!picture)return;
  stage.querySelector('.mount').replaceChildren(canvas);observer.observe(stage);draw();
 }
 return {mount,run,clear}
}
