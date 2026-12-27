// Keep the task taxonomy and study metadata off the collapsed phone homepage.
const compact=matchMedia('(max-width: 760px)');
const trigger=document.querySelector('.atlas-toggle');
const dropdown=document.getElementById('brain-region');
// Keep the collapsed controls accessible in either language before the map downloads.
function placeholderLabels(){
  const en=document.documentElement.dataset.ui==='en';
  const label=en?'Region or task':'选脑区或任务';
  dropdown.setAttribute('aria-label',label);
  dropdown.options[0].textContent=label;
  document.querySelector('.atlas-reset').setAttribute('aria-label',en?'Reset view':'复位');
  document.querySelector('#brain-hint').textContent=en?'Drag to rotate · Click a region':'拖动旋转，点选脑区查研究';
}
placeholderLabels();
document.addEventListener('cangjingge:language',placeholderLabels);
let loading;
function prepare(){
  if(loading)return;
  if(compact.matches && trigger?.getAttribute('aria-expanded')==='false' &&
    !new URLSearchParams(location.hash.slice(1)).has('task'))return;
  loading=import('./brain-search.mjs?v=7').then(m=>{
    document.removeEventListener('cangjingge:language',placeholderLabels);
    mount(m);
    dropdown.disabled=false;
    compact.removeEventListener('change',prepare);
    trigger?.removeEventListener('click',onOpen);
    window.removeEventListener('hashchange',prepare);
  }).catch(()=>{
    loading=null;
    const hint=document.querySelector('.atlas-loading');
    if(hint)hint.textContent=document.documentElement.dataset.ui==='en'?'Refresh to load the map':'脑图加载失败，请刷新重试';
  });
}
function onOpen(){queueMicrotask(prepare)}
dropdown.disabled=true;
trigger?.addEventListener('click',onOpen);
compact.addEventListener('change',prepare);
window.addEventListener('hashchange',prepare);
prepare();
function mount({pickRegion,labelRegion,connectSearch}){
// fsaverage5 pial surfaces. Coordinates are centered and stored in quarter-mm units.
// Colors, links and moving lights are artwork, not measurements.
const canvas=document.getElementById('atlas-cortex');
const stage=canvas.parentElement;
const overlay=document.getElementById('atlas-signal');
const toggle=document.getElementById('atlas-motion');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const poster=stage.querySelector('img');
let visible=true, paused=reduce.matches, time=0, frame=0, last=0, draw;
const reset=document.querySelector('.atlas-reset');
const views=document.querySelector('.cortex-views');
// In the fixed superior projection screen x increases with fsaverage RAS x.
const sides=document.createElement('div');
sides.className='atlas-sides';sides.translate=false;sides.hidden=true;
sides.setAttribute('aria-hidden','true');
for(const side of ['L','R']){
 const letter=document.createElement('span');letter.textContent=side;sides.append(letter);
}
stage.append(sides);
if(views){
 views.hidden=true;
 views.addEventListener('click',e=>{
   const view=e.target.dataset.view;
   if(!view)return;
   rotate(view==='right'?Math.PI:view==='top'?Math.PI/2:0,view==='top'?Math.PI/2:0);
 });
}
const initial=[Math.PI+.23,.31];
let [yaw,pitch]=initial,drag=null,pending=0,manual=false;
let active=0,hover=0,pick=()=>0,lastSpin=initial;
const search=connectSearch((code,orient)=>{
  active=code;
  if(orient&&code){
    const angle=code>10?Math.PI:0;
    point(0);
    rotate(angle+(code>10?1:-1)*(code%10===5?-.65:.23),code%10===3?.67:.31);
  }
  refresh();
});
function point(code){
  if(code===hover)return;
  hover=code;
  search.hover(code);
  refresh();
}
const english=()=>document.documentElement.dataset.ui==='en';
function labels(){
  const en=english();
  reset.title=en?'Reset view':'复位';
  reset.setAttribute('aria-label',reset.title);
  stage.setAttribute('aria-label',en?'Rotate the cortex with the arrow keys. Home resets the view.':'拖动或按方向键旋转皮层，按 Home 复位');
  toggle.setAttribute('aria-label',paused?(en?'Play animation':'播放动画'):(en?'Pause animation':'暂停动画'));
  toggle.title=toggle.getAttribute('aria-label');
}
// Localize controls even before the mobile WebGL view has been opened.
labels();
document.addEventListener('cangjingge:language',labels);
function refresh(){
  if(!pending)pending=requestAnimationFrame(()=>{pending=0;if(draw&&visible&&!document.hidden)draw()});
}
function rotate(x,y){
  sides.hidden=x!==Math.PI/2||y!==Math.PI/2;
  manual=true;yaw=x;pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,y));refresh();
}
function resetView(){
  sides.hidden=true;
  point(0);manual=false;[yaw,pitch]=initial;time=0;refresh();
}
function interact(){
  stage.tabIndex=0;
  stage.setAttribute('role','group');
  let tapped=0;
  stage.addEventListener('pointerdown',e=>{
    tapped=0;
    if(!e.isPrimary||e.button!==0||!draw)return;
    stage.setPointerCapture(e.pointerId);
    [yaw,pitch]=lastSpin;manual=true;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag){
      if(e.pointerType==='mouse'&&draw)point(pick(e));
      return;
    }
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;point(0);
    const rate=5/stage.clientWidth;
    rotate(drag.yaw-dx*rate,drag.pitch+dy*rate);
  });
  stage.addEventListener('pointerleave',()=>point(0));
  stage.addEventListener('pointerup',e=>{
    if(!draw||drag?.id!==e.pointerId||drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=6)return;
    tapped=pick(e);
  });
  // Allow the native click to finish before moving the page. Scrolling
  // during touchend would send the compatibility click to a result tab.
  stage.addEventListener('click',()=>{
    const code=tapped;
    tapped=0;
    if(code)search.choose(code);
  });
  stage.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){drag=null;stage.classList.remove('dragging')}
  });
  stage.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const delta={ArrowRight:[-.22,0],ArrowLeft:[.22,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];
    if(e.key==='Home')resetView();
    else if(delta)rotate(yaw+delta[0],pitch+delta[1]);
    else return;
    e.preventDefault();
  });
  reset.onclick=resetView;
  new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
}


function display(){
  labels();
  toggle.querySelector('path').setAttribute('d',paused?'M3 1 13 7 3 13Z':'M3 2h3v10H3zM8 2h3v10H8z');
  cancelAnimationFrame(frame);
  last=0;
  if(visible&&!document.hidden&&!paused&&draw)frame=requestAnimationFrame(tick);
}
function tick(now){
  frame=requestAnimationFrame(tick);
  if(last && now-last<(compact.matches?52:31))return;
  time+=last?Math.min(75,now-last)/1000:0;
  last=now;
  draw();
}
function shader(gl,type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  return sh;
}
function build(gl,data,parcels){
  if(parcels.length!==20484)throw Error('Invalid cortical label count');
  const regions=Float32Array.from(parcels,(label,i)=>labelRegion(label,i>=10242));
  const vertices=new Int16Array(data,0,20484*3);
  const triangles=new Uint16Array(data,vertices.byteLength);
  // Area-weighted vertex normals and a soft geometric shadow in sulci.
  // Both come from the displayed pial mesh. No functional data are mapped.
  const normals=new Float32Array(vertices.length);
  const lap=new Float32Array(vertices.length);
  const tint=new Float32Array(vertices.length/3);
  for(let f=0;f<triangles.length;f+=3){
    const a=triangles[f]*3,b=triangles[f+1]*3,c=triangles[f+2]*3;
    for(let k=0;k<3;k++){
      const u=(k+1)%3,v=(k+2)%3;
      const cross=(vertices[b+u]-vertices[a+u])*(vertices[c+v]-vertices[a+v])-
                  (vertices[b+v]-vertices[a+v])*(vertices[c+u]-vertices[a+u]);
      const total=vertices[a+k]+vertices[b+k]+vertices[c+k];
      for(const i of [a,b,c]){
        normals[i+k]+=cross;
        lap[i+k]+=total-3*vertices[i+k];
      }
    }
  }
  for(let i=0;i<vertices.length;i+=3){
    const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
    let curve=0;
    for(let k=i;k<i+3;k++){normals[k]/=length;curve+=normals[k]*lap[k]}
    tint[i/3]=Math.max(.42,Math.min(1,.92-curve*.005));
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,`
    attribute vec3 pos, normal;
    attribute float tint, region;
    uniform float selection;
    varying float marked;
    uniform mediump float dark;
    varying vec3 n;
    varying float shadow;
    vec3 turn(vec3 p,vec4 r){
      float x=-p.y*r.x+p.x*r.y, z=-p.x*r.x-p.y*r.y;
      return vec3(x,p.z*r.z-z*r.w,z*r.z+p.z*r.w);
    }
    uniform vec4 spin;
    uniform float fit;
    void main(){
      vec3 v=pos/400.;
      float x = -v.y*spin.x+v.x*spin.y;
      float z = -v.x*spin.x-v.y*spin.y;
      float y = v.z*spin.z-z*spin.w;
      z = z*spin.z+v.z*spin.w;
      gl_Position=vec4(fit*vec2(.962*x+.075*y,1.145*y-.09*x),-z*.72,1.);
      n=turn(normal,spin);
      shadow=tint;
      marked=selection>0. && region==selection?1.:0.;
    }`));
  gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying float marked;
    varying vec3 n;
    varying float shadow;
    uniform mediump float dark;
    void main(){

        vec3 N=normalize(n);
        float diff=max(0.,dot(N,normalize(vec3(-.46,.74,.78))));
        float rim=pow(1.-clamp(N.z,0.,1.),3.);
        float highlight=pow(max(0.,dot(N,normalize(vec3(-.28,.48,1.)))),18.);
        vec3 deep=mix(vec3(.08,.24,.52),vec3(.025,.09,.23),dark);
        vec3 ice=mix(vec3(.8,.94,1.),vec3(.28,.75,.99),dark);
        vec3 rgb=mix(deep,ice,.23+.72*diff)*shadow;
        rgb+=vec3(.10,.26,.34)*rim+vec3(.17,.13,.10)*highlight;
        vec3 selected=mix(vec3(.52,.14,.045),vec3(1.,.77,.38),.15+.85*diff)*shadow;
        gl_FragColor=vec4(mix(rgb,selected,smoothstep(.28,.70,marked)),1.);
    }`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const bind=(kind,arr)=>{
    const buf=gl.createBuffer();gl.bindBuffer(kind,buf);gl.bufferData(kind,arr,gl.STATIC_DRAW);
  };
  bind(gl.ARRAY_BUFFER,vertices);
  const position=gl.getAttribLocation(program,'pos');
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.SHORT,false,0,0);
  for(const [name,data,size] of [['normal',normals,3],['tint',tint,1],['region',regions,1]]){
    bind(gl.ARRAY_BUFFER,data);
    const attr=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,size,gl.FLOAT,false,0,0);
  }
  bind(gl.ELEMENT_ARRAY_BUFFER,triangles);
  const projected=new Float32Array(vertices.length);
  let zoom=1;
  pick=e=>{
    const b=canvas.getBoundingClientRect();
    return pickRegion((2*(e.clientX-b.left)/b.width-1)/zoom,
      (1-2*(e.clientY-b.top)/b.height)/zoom,projected,triangles,regions);
  };
  const uniform=k=>gl.getUniformLocation(program,k);
  const spin=uniform('spin'),selection=uniform('selection');
  const dark=uniform('dark'),fit=uniform('fit');
  gl.enable(gl.DEPTH_TEST);
  const ctx=overlay.getContext('2d');
  const nodes=[[-.52,.24],[-.25,.44],[.18,.35],[.48,.12],[.24,-.22],[-.15,-.05],[-.56,-.12],[.66,-.06],[-.06,.58],[.07,-.38]];
  // Attach the glows to actual surface vertices rather than to fixed screen pixels.
  const anchors=nodes.map(([x,y])=>{
    let best=Infinity,offset=0;
    for(let i=0;i<vertices.length;i+=3){
      const score=(x+vertices[i+1]/400)**2+(y-vertices[i+2]/400)**2-.04*vertices[i]/400;
      if(score<best){best=score;offset=i;}
    }
    return Array.from(vertices.slice(offset,offset+3),v=>v/400);
  });
  const links=[[0,2,-.30],[0,5,.06],[1,4,-.06],[2,7,-.10],[3,4,.08],[0,6,.05],[1,8,-.06],[5,9,.08],[2,5,.05],[3,8,.14],[6,9,.17],[5,7,-.08]];
  const dot=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();};
  let w=0;
  function resize(){
    w=Math.max(480,Math.min(compact.matches?720:1440,Math.ceil(stage.clientWidth*Math.max(1.6,devicePixelRatio))));
    canvas.width=overlay.width=w;
    canvas.height=overlay.height=Math.round(w*5/6);
    gl.viewport(0,0,w,canvas.height);
    ctx.setTransform(w/600,0,0,w/600,0,0);
  }
  resize();
  const render=()=>{
    const auto=manual||reduce.matches?0:1;
    const h=yaw+auto*.18*Math.sin(time*.3),v=pitch+auto*.07*Math.sin(time*.41);
    lastSpin=[h,v];
    const [a,b,c,d]=[Math.cos(h),Math.sin(h),Math.cos(v),Math.sin(v)];
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(spin,a,b,c,d);
    // Keep the full mesh in frame at steep angles, including the vertex view.
    let extent=.96;
    for(let i=0;i<vertices.length;i+=3){
      const x=(-vertices[i+1]*a+vertices[i]*b)/400;
      const y=(vertices[i+2]*c+(vertices[i]*a+vertices[i+1]*b)*d)/400;
      projected[i]=.962*x+.075*y;
      projected[i+1]=1.145*y-.09*x;
      projected[i+2]=((-vertices[i]*a-vertices[i+1]*b)*c+vertices[i+2]*d)/400;
      extent=Math.max(extent,Math.abs(projected[i]),Math.abs(projected[i+1]));
    }
    zoom=.96/extent;
    gl.uniform1f(fit,zoom);
    gl.uniform1f(dark,document.body.classList.contains('quarto-dark')?1:0);
    gl.uniform1f(selection,hover||active);
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
    ctx.clearRect(0,0,600,500);
    if(hover||active)return;
    const xy=anchors.map(([i,j,k])=>{
      const x=-j*a+i*b, y=k*c-(-i*a-j*b)*d;
      return [300+300*zoom*(.962*x+.075*y),250-250*zoom*(1.145*y-.09*x),(-i*a-j*b)*c+k*d];
    });
    links.forEach(([start,end,curve],index)=>{
      ctx.globalAlpha=Math.min(1,Math.max(0,Math.min(xy[start][2],xy[end][2])*5));
      const [x,y]=xy[start],[u,v]=xy[end],p=(x+u)/2+(y-v)*curve,q=(y+v)/2+(u-x)*curve;
      ctx.strokeStyle=start===0?'#ffc296ae':'#aceeff70';ctx.lineWidth=.85;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(p,q,u,v);ctx.stroke();
      const f=(index*.28+time*.18)%1,g=1-f;
      dot(g*g*x+2*g*f*p+f*f*u,g*g*y+2*g*f*q+f*f*v,1.6,start===0?'#ffca95':'#c4ffff');
    });
    xy.forEach(([x,y],n)=>{
      ctx.globalAlpha=Math.min(1,Math.max(0,xy[n][2]*5));
      const hot=n===0||n===4, r=(n===0?48:20)*(1+.16*Math.sin(time*1.85+n));
      const light=ctx.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,hot?'#ff9054':'#83edff');light.addColorStop(.35,hot?'#ff784579':'#1abffe55');light.addColorStop(1,hot?'#ff884500':'#23c5ff00');
      dot(x,y,r,light);dot(x,y,n===0?5:3,'#fff');
      if(n===0){ctx.strokeStyle='#ffe1bcaa';ctx.beginPath();ctx.arc(x,y,r*.26,0,6.284);ctx.stroke();}
    });
  };
  const observer=new ResizeObserver(()=>{resize();render();});
  observer.observe(stage);
  canvas.addEventListener('webglcontextlost',()=>observer.disconnect(),{once:true});
  return render;
}
const loader=stage.querySelector('.atlas-loading');
function fallback(){
  sides.hidden=true;
  loader.hidden=true;
  views.hidden=true;
  poster.src=poster.dataset.src;
  poster.hidden=false;
  toggle.hidden=reset.hidden=true;
  stage.classList.remove('ready');
}
async function init(){
  try{
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl)return fallback();
    const [data,labels]=await Promise.all(['cortex.bin','cortex-regions.bin'].map(async file=>{
      const response=await fetch(new URL(file,import.meta.url));
      if(!response.ok)throw Error(file);
      return response.arrayBuffer();
    }));
    draw=build(gl,data,new Uint8Array(labels));draw();
    loader.hidden=poster.hidden=true;views.hidden=toggle.hidden=reset.hidden=false;stage.classList.add('ready');
    interact();
    stage.dispatchEvent(new Event('atlas:ready'));
    canvas.addEventListener('webglcontextlost',()=>{
      paused=true;draw=null;display();fallback();canvas.hidden=overlay.hidden=true;
      stage.classList.remove('ready');stage.removeAttribute('tabindex');
      stage.removeAttribute('aria-label');stage.dispatchEvent(new Event('atlas:ready'));
    });
    toggle.onclick=()=>{paused=!paused;display();};
    reduce.onchange=()=>{paused=reduce.matches;display();};
    document.addEventListener('visibilitychange',display);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;display();if(visible)refresh();}).observe(stage);
    display();
  }catch{
    paused=true;cancelAnimationFrame(frame);
    fallback();
  }
}
// A collapsed mobile map needs neither a WebGL context nor the mesh.
const opener=document.querySelector('.atlas-toggle');
function start(){
  if(compact.matches&&opener?.getAttribute('aria-expanded')==='false')return;
  opener?.removeEventListener('click',scheduleStart);
  compact.removeEventListener('change',start);
  init();
}
function scheduleStart(){queueMicrotask(start)}
opener?.addEventListener('click',scheduleStart);
compact.addEventListener('change',start);
start();

}
