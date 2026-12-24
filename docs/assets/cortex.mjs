// fsaverage5 pial surfaces. Coordinates are centered and stored in quarter-mm units.
// Colors, links and moving lights are artwork, not measurements.
const canvas=document.getElementById('atlas-cortex');
const stage=canvas.parentElement;
const overlay=document.getElementById('atlas-signal');
const toggle=document.getElementById('atlas-motion');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width: 760px)');
const poster=stage.querySelector('img');
let visible=true, paused=reduce.matches, time=0, frame=0, last=0, draw;
let pointer=[0,0],tilt=[0,0];

function display(){
  toggle.setAttribute('aria-label',paused?'播放动画':'暂停动画');
  toggle.title=toggle.getAttribute('aria-label');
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
function build(gl,data){
  const vertices=new Int16Array(data,0,20484*3);
  const triangles=new Uint16Array(data,vertices.byteLength);
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,`
    attribute vec3 pos;
    uniform vec4 spin;
    uniform float t, scale;
    uniform mediump float lines;
    varying vec4 color;
    void main(){
      vec3 v=pos/400.;
      float x = -v.y*spin.x+v.x*spin.y;
      float z = -v.x*spin.x-v.y*spin.y;
      float y = v.z*spin.z-z*spin.w;
      z = z*spin.z+v.z*spin.w;
      gl_Position=vec4(.962*x+.075*y,1.145*y-.09*x,0.,1.);
      float near=smoothstep(-.08,.65,z);
      float rim=smoothstep(.30,.85,length(vec2(x,y)));
      float pulse=pow(max(.0,cos(5.*x-2.6*y-t*.92)),12.);
      float focus=1.-smoothstep(.02,.50,length(vec2(x+.45,y-.22)));
      float bright=.24+.76*near;
      float seed=fract(sin(dot(pos.xy,vec2(.23,1.125)))*152.7);
      vec3 blue=mix(vec3(.11,.32,1.),vec3(.16,.95,1.),clamp(.55-.43*x+.3*y+.13*sin(4.*v.z),0.,1.));
      blue=mix(blue,vec3(.78,.95,1.),.16+.23*pulse+.09*rim);
      blue=mix(blue,vec3(1.,.46,.25),focus*.78);
      gl_PointSize=scale*(.68+seed*.60+near*.51+pulse*.42);
      color=vec4(blue,bright*mix(.68+seed*.17,.185,lines)*(.84+.44*pulse+.17*rim));
    }`));
  gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,`
    precision mediump float;
    uniform mediump float lines;
    varying vec4 color;
    void main(){
      float a=color.a;
      if(lines<.5)a*=1.-smoothstep(.23,.51,length(gl_PointCoord-vec2(.5)));
      gl_FragColor=vec4(color.rgb*a,a);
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
  const edges=[];
  for(let i=0;i<triangles.length;i+=3){
    for(let k=0;k<3;k++){
      const a=triangles[i+k],b=triangles[i+(k+1)%3];
      if(a<b)edges.push(a,b);
    }
  }
  bind(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(edges));
  const uniform=k=>gl.getUniformLocation(program,k);
  const spin=uniform('spin'),t=uniform('t'),lines=uniform('lines'),scale=uniform('scale');
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  const ctx=overlay.getContext('2d');
  const nodes=[[-.52,.24],[-.25,.44],[.18,.35],[.48,.12],[.24,-.22],[-.15,-.05],[-.56,-.12],[.66,-.06],[-.06,.58],[.07,-.38]];
  // Attach the glows to actual surface vertices rather than to fixed screen pixels.
  const anchors=nodes.map(([x,y])=>{
    let best=Infinity,offset=0;
    for(let i=0;i<vertices.length;i+=3){
      const score=(x+vertices[i+1]/400)**2+(y-vertices[i+2]/400)**2+.04*vertices[i]/400;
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
    tilt=tilt.map((v,i)=>v+(pointer[i]-v)*.075);
    const yaw=-.16+.19*Math.sin(time*.30)+tilt[0]*.23;
    const pitch=.29+.08*Math.sin(time*.41)+tilt[1]*.14;
    const [a,b,c,d]=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)];
    // Navigation markers follow the same view rotation, not calibrated cortical sites.
    for(const pin of stage.querySelectorAll('.target-pin')){
      const x=parseFloat(pin.style.left)/100-.5,y=parseFloat(pin.style.top)/100-.5;
      const dx=x*(a-1)+.09*(b+.159),dy=y*(c-.958)+.12*(d-.286);
      pin.style.translate=dx*stage.clientWidth+'px '+dy*stage.clientHeight+'px';
    }
    gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(spin,a,b,c,d);
    gl.uniform1f(scale,Math.max(1.35,w/600));gl.uniform1f(t,time);
    gl.uniform1f(lines,1);gl.drawElements(gl.LINES,edges.length,gl.UNSIGNED_SHORT,0);
    gl.uniform1f(lines,0);gl.drawArrays(gl.POINTS,0,vertices.length/3);
    ctx.clearRect(0,0,600,500);
    const xy=anchors.map(([i,j,k])=>{
      const x=-j*a+i*b, y=k*c-(-i*a-j*b)*d;
      return [300+300*(.962*x+.075*y),250-250*(1.145*y-.09*x)];
    });
    links.forEach(([start,end,curve],index)=>{
      const [x,y]=xy[start],[u,v]=xy[end],p=(x+u)/2+(y-v)*curve,q=(y+v)/2+(u-x)*curve;
      ctx.strokeStyle=start===0?'#ffc296ae':'#aceeff70';ctx.lineWidth=.85;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(p,q,u,v);ctx.stroke();
      const f=(index*.28+time*.18)%1,g=1-f;
      dot(g*g*x+2*g*f*p+f*f*u,g*g*y+2*g*f*q+f*f*v,1.6,start===0?'#ffca95':'#c4ffff');
    });
    xy.forEach(([x,y],n)=>{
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
async function init(){
  try{
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl)return;
    const response=await fetch(new URL('cortex.bin',import.meta.url));
    if(!response.ok)throw Error('surface');
    draw=build(gl,await response.arrayBuffer());draw();
    poster.hidden=true;toggle.hidden=false;stage.classList.add('ready');
    canvas.addEventListener('webglcontextlost',()=>{
      paused=true;display();poster.hidden=false;toggle.hidden=true;canvas.hidden=overlay.hidden=true;
    });
    toggle.onclick=()=>{paused=!paused;display();};
    stage.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||paused)return;
      const r=stage.getBoundingClientRect();
      pointer=[2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1];
    });
    stage.onpointerleave=()=>pointer=[0,0];
    reduce.onchange=()=>{paused=reduce.matches;display();};
    document.addEventListener('visibilitychange',display);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;display();}).observe(stage);
    display();
  }catch{
    paused=true;cancelAnimationFrame(frame);
    poster.hidden=false;toggle.hidden=true;stage.classList.remove('ready');
  }
}
init();
