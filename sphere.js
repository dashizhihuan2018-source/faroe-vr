// Copyright © 2026 Nankong. 保留所有权利
// One 4 × 2 array of spherical tiles. Each layer carries an 8 px overlap from the native render.
'use strict';
async function readSphereTile(id,signal){
 const res=await fetch('vr/'+id+'.webp',{signal});
 if(!res.ok)throw Error('tile '+res.status);
 const body=await res.blob();
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(body,{colorSpaceConversion:'none'})}catch(e){}
 }
 const image=new Image(),src=URL.createObjectURL(body);
 try{image.src=src;await image.decode();return image}finally{URL.revokeObjectURL(src)}
}
function createPanorama(stage){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2');
 const prog=gl.createProgram();
 function attach(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(prog,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 out vec2 clip;
 void main(){
   clip=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
   gl_Position=vec4(clip,0.,1.);
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 precision highp sampler2DArray;
 in vec2 clip;
 out vec4 colour;
 uniform sampler2DArray band;
 uniform sampler2D overview;
 uniform int pieces;
 uniform vec3 forward,side,up;
 uniform float tile;
 vec3 sphere(vec2 uv) {
   vec2 pos=vec2(fract(uv.x)*4.,clamp(uv.y*2.,0.,1.9999999));
   float layer=floor(pos.x)+floor(pos.y)*4.;
   if((pieces&(1<<int(layer)))==0)return texture(overview,vec2(fract(uv.x),clamp(uv.y,0.,1.))).rgb;
   return texture(band, vec3((fract(pos)*tile+8.)/(tile+16.),layer)).rgb;
 }
 void main(){
   vec3 d=normalize(forward+clip.x*side+clip.y*up);
   vec2 uv=vec2(.5+atan(d.x,d.z)/6.28318530718,.5-asin(clamp(d.y,-1.,1.))/3.14159265359);
   vec2 a=dFdx(uv),b=dFdy(uv);
   a.x-=round(a.x); b.x-=round(b.x);
   vec2 one=(a+b)*.25,two=(a-b)*.25;
   vec3 c=sphere(uv);
   if(max(length(a),length(b))*tile*4.>1.18)
    c=(sphere(uv-one)+sphere(uv+one)+sphere(uv-two)+sphere(uv+two))*.25;
   colour=vec4(c,1.);
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 const u=Object.fromEntries(['forward','side','up','tile','overview','pieces','band'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const target=gl.TEXTURE_2D_ARRAY,overview=gl.createTexture();
 gl.uniform1i(u.band,0);gl.uniform1i(u.overview,1);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,overview);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.activeTexture(gl.TEXTURE0);
 let pieces=0,controller;
 let tex=null,config,yaw=0,pitch=0,zoom=1,frame=0,stable=false,job=0,span=0;
 const points=new Map(),immersive=()=>document.fullscreenElement===stage||stage.classList.contains('expanded');
 const clamp=(x,l,r)=>Math.min(Math.max(x,l),r);
 const set=(a,b,c)=>{yaw=a; pitch=clamp(b,-Math.PI/2,Math.PI/2);zoom=clamp(c,.38,1.79);request()};
 const home=()=>set(0,config.pitch,1);
 function draw(){
  frame=0;if(!stable||!canvas.isConnected||gl.isContextLost())return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio||1,3,4096/Math.max(w,h));
  const W=Math.round(w*ratio),H=Math.round(h*ratio);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  gl.viewport(0,0,W,H);
  const ar=W/H;
  const fx=Math.min(config.focal,ar*.79)*zoom,fy=fx/ar;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const roll=config.roll*Math.max(0,1-Math.abs(yaw)*1.3-Math.abs(pitch-config.pitch)*2);
  const c=Math.cos(roll),s=Math.sin(roll);
  gl.uniform3f(u.forward,sy*cp,sp,cy*cp);
  gl.uniform3f(u.side,(cy*c-sy*sp*s)*fx,cp*s*fx,(-sy*c-cy*sp*s)*fx);
  gl.uniform3f(u.up,(-sy*sp*c-cy*s)*fy,cp*c*fy,(-cy*sp*c+sy*s)*fy);
  gl.uniform1i(u.pieces,pieces);gl.uniform1f(u.tile,span);gl.drawArrays(gl.TRIANGLES,0,3);
  canvas.dataset.pose=JSON.stringify([config.key,'sphere',...config.eye,yaw,pitch,zoom,2*Math.atan(fy),span*4]);
  canvas.dataset.tiles=String(pieces);canvas.dataset.source=pieces===255?(span*4)+'×'+(span*2):'2048×1024+';
  for(const b of stage.querySelectorAll('[data-lens]'))b.setAttribute('aria-pressed',zoom===(b.dataset.lens==='match'?1:1.49));
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 const observer=new ResizeObserver(request);observer.observe(stage);
 function run(k){
  if(!stable)return;
  if(k==='home'||k==='match')home();
  if(k==='wide')set(yaw,pitch,1.49);
  if(k==='in'||k==='out')set(yaw,pitch,zoom*(k==='in'?.8:1.25));
 }
 canvas.tabIndex=0;canvas.setAttribute('role','application');
 const gap=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 canvas.onpointerdown=e=>{
  if(!stable||e.button!==0)return;
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 };
 canvas.onpointermove=e=>{
  const p=points.get(e.pointerId);if(!p)return;
  const prev=gap(),dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  if(points.size>1){if(gap()>3&&prev>3)set(yaw,pitch,zoom*prev/gap());return}
  const mobile=e.pointerType==='touch'&&!immersive();
  if(mobile&&Math.abs(dx)<=Math.abs(dy))return;
  const gain=1.8*zoom/canvas.clientWidth;
  set(yaw-dx*gain,pitch+(mobile?0:dy*gain),zoom);
 };
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>points.delete(e.pointerId);
 canvas.addEventListener('wheel',e=>{
  if(!stable||(!immersive()&&!e.ctrlKey&&!e.shiftKey))return;
  e.preventDefault();e.stopPropagation();set(yaw,pitch,zoom*Math.exp(clamp(e.deltaY*.002,-.5,.5)))
 },{passive:false});
 canvas.onkeydown=e=>{
  const turn={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.11],ArrowDown:[0,-.11]}[e.key];
  if(turn){e.preventDefault();set(yaw+turn[0],pitch+turn[1],zoom)}
  const cmd={Home:'home','+':'in','=':'in','-':'out'}[e.key];if(cmd){e.preventDefault();run(cmd)}
  if(e.key===' '){e.preventDefault();stage.classList.toggle('clean')}
 };
 canvas.ondblclick=()=>stage.classList.toggle('clean');canvas.oncontextmenu=e=>e.preventDefault();
 const touchReset=()=>points.clear();document.addEventListener('fullscreenchange',touchReset);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stable=false;++job;if(span===3072)stage.dataset.low="1";stage.dispatchEvent(new Event('spherefailed'))});
 function allocate(n){
  if(tex)gl.deleteTexture(tex);
  tex=gl.createTexture();gl.bindTexture(target,tex);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texStorage3D(target,1,gl.RGBA8,n+16,n+16,8);
  if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(tex);tex=null;return false}
  span=n;return true;
 }
 async function show(site,progress){
  const task=++job;stable=false;points.clear();
  if(gl.isContextLost())throw Error('context lost');
  if(!tex&&!(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=3088&&!stage.dataset.low&&allocate(3072))&&!allocate(1536))throw Error('texture storage');
  controller?.abort();controller=new AbortController();
  const signal=controller.signal, previous=stage.dataset.resume===site.key&&config?.key===site.key;
  if(!previous){
   const cover=await readSphereTile(site.key+'-base',signal);
   if(job!==task){cover.close?.();return}
   if(cover.width!==2048||cover.height!==1024)throw Error('preview size');
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,overview);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cover);cover.close?.();
   gl.activeTexture(gl.TEXTURE0);
   if(gl.getError()!==gl.NO_ERROR)throw Error('preview texture');
   config=site;pieces=0;stable=true;home();
  }
  stable=true;delete stage.dataset.resume;
  canvas.setAttribute('aria-label',site.title+'，拖动或使用方向键环视，空格隐藏控件，Home 复位');
  stage.querySelector('.mount').replaceChildren(canvas);cancelAnimationFrame(frame);draw();
  let queue=[5,6,1,2,0,3,4,7].filter(i=>!(pieces&(1<<i))),done=8-queue.length;
  progress(done);
  // Reorder outstanding tiles as the visitor turns. The overview always
  // covers the missing directions, including the two poles and rear meridian.
  const rank=k=>{
   const longitude=(k%4-1.5)*Math.PI/2, latitude=k<4?Math.PI/4:-Math.PI/4;
   return Math.cos(latitude)*Math.cos(pitch)*Math.cos(longitude-yaw)+Math.sin(latitude)*Math.sin(pitch);
  };
  async function next(){
   while(job===task&&queue.length){
    queue.sort((a,b)=>rank(b)-rank(a));
    const i=queue.shift();let img;
    try{
     img=await readSphereTile(site.key+'-'+span+'-'+i,signal);
     if(job!==task||signal.aborted)return;
     if(img.width!==span+16||img.height!==span+16)throw Error('tile dimensions');
     gl.bindTexture(target,tex);
     gl.texSubImage3D(target,0,0,0,i,span+16,span+16,1,gl.RGBA,gl.UNSIGNED_BYTE,img);
     if(gl.getError()!==gl.NO_ERROR)throw Error('texture upload');
     pieces|=1<<i;progress(++done);request();
    }finally{img?.close?.()}
   }
  }
  try{await Promise.all([next(),next()])}catch(e){
   if(task!==job)return;
   controller.abort();stage.dataset.resume=site.key;
   throw e
  }
  if(job!==task)return;
  if(pieces!==255)throw Error('missing tile');
  cancelAnimationFrame(frame);draw();return span*4;
 }
 return {show,run,dispose(){++job;stable=false;controller?.abort();observer.disconnect();document.removeEventListener('fullscreenchange',touchReset);if(tex)gl.deleteTexture(tex);gl.deleteTexture(overview);gl.deleteProgram(prog)}};
}
