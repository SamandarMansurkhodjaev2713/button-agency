import{a as e,i as t,r as n}from"./prefs.mVWf9cR6.js";import{r}from"./smooth.BeExpfUV.js";var i=`#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`,a=`#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uTime, uScale, uHeat;
uniform vec4 uPts[3];   // xy (css px, top-left origin), z strength, w radius (px)
uniform vec3 uMouse;    // xy css px, z strength
uniform vec3 uTrail[5]; // the gaze path behind the cursor: xy css px, z strength
uniform vec4 uPulse;    // a click: xy css px, z age 0..1, w strength
uniform float uAsp[3];  // horizontal stretch of each peak (words are wide)

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  float t = uTime;

  // slow terrain so contours exist everywhere, very faint
  vec2 q = px * 0.0021;
  float terrain = fbm(q + vec2(t * 0.015, -t * 0.01) + fbm(q * 1.7 - t * 0.02) * 0.6);
  float f = (terrain - 0.35) * 0.55;

  for (int i = 0; i < 3; i++){
    vec2 d = px - uPts[i].xy;
    d.x /= uAsp[i];
    f += uPts[i].z * exp(-dot(d, d) / max(uPts[i].w * uPts[i].w, 1.0));
  }
  // resting peaks stay in the ember bands so the red accent word on top of them stays readable;
  // only live input (cursor, clicks, scroll) can push the map to full red
  f = min(f, 0.6);
  vec2 dm = px - uMouse.xy;
  f += uMouse.z * 1.3 * exp(-dot(dm, dm) / (190.0 * 190.0));

  // the cursor leaves a cooling trail, like a scanpath in eye-tracking software
  for (int i = 0; i < 5; i++){
    vec2 dt = px - uTrail[i].xy;
    float r = 150.0 - float(i) * 16.0;
    f += uTrail[i].z * exp(-dot(dt, dt) / (r * r));
  }
  // a click sends a ring through the contours
  float dp = length(px - uPulse.xy);
  float wave = (dp - uPulse.z * 1100.0) / 90.0;
  f += uPulse.w * (1.0 - uPulse.z) * exp(-wave * wave) * 0.9;

  // scroll heat: a hot spot on the accent word that swells to fill the screen
  vec2 dh = px - uPts[1].xy;
  float R = mix(180.0, 2.2 * max(uRes.x, uRes.y) / uScale, uHeat * uHeat);
  f += uHeat * 1.7 * exp(-dot(dh, dh) / (R * R)) + uHeat * uHeat * 1.2;

  // colour bands: ink → ember → crimson → signal red, like a thermal camera in the brand
  // palette. White display type stays readable on every band.
  vec3 paper = vec3(0.043, 0.043, 0.051);
  vec3 sand  = vec3(0.17, 0.035, 0.07);
  vec3 coral = vec3(0.56, 0.03, 0.16);
  vec3 red   = vec3(1.0, 0.102, 0.314);
  float h = clamp(f, 0.0, 1.4 + uHeat * 2.0);
  float band = floor(h * 9.0) / 9.0;
  float sh = mix(band, h, 0.3);
  vec3 col = mix(paper, sand, smoothstep(0.08, 0.42, sh));
  col = mix(col, coral, smoothstep(0.4, 0.85, sh) * 0.9);
  col = mix(col, red, smoothstep(0.85, 1.25, sh) * mix(0.7, 1.0, uHeat));

  // isolines (anti-aliased with screen-space derivatives)
  float v = f * 9.0;
  float w = max(fwidth(v), 1e-4);
  float dist = abs(fract(v) - 0.5);            // 0.5 on the line… flip so 0 is on the line
  dist = 0.5 - dist;
  float line = 1.0 - smoothstep(0.0, 1.2 * w, dist);
  float lineA = line * mix(0.16, 0.6, smoothstep(0.25, 1.0, h)) * (1.0 - smoothstep(0.55, 0.95, uHeat));
  vec3 lineCol = mix(vec3(0.42, 0.40, 0.43), vec3(1.0, 0.45, 0.58), smoothstep(0.3, 0.9, h));
  col = mix(col, lineCol, lineA);

  // fade into the page at the bottom edge so the section joins it seamlessly
  float edge = max(smoothstep(0.0, 0.1, gl_FragCoord.y / uRes.y), smoothstep(0.0, 0.25, uHeat));
  col = mix(paper, col, edge);

  o = vec4(col, 1.0);
}`;function o(){let o=document.querySelector(`[data-attention]`),s=o?.querySelector(`[data-heat]`);if(!o||!s)return;let c=()=>[...o.querySelectorAll(`.hero__display .w`)],l=()=>{let e=[...o.querySelectorAll(`.hero__display .line`)],t=e[e.length-1];return t?.querySelector(`em .w`)??t?.querySelector(`.w:last-child`)??null},u=e=>e&&e.getClientRects().length&&e.offsetWidth?e:null,d=()=>u(o.querySelector(`[data-gaze-target="cta"]`))??u(o.querySelector(`.hero__proof li:nth-child(2) .hero__proof-value`)),f={radius:0,x:-9999,y:-9999,z:0},p=[{el:()=>c()[0]??null,at:.5,dur:1.4,strength:1,...f},{el:l,at:1.5,dur:1.6,strength:1.1,...f},{el:d,at:2.6,dur:1.4,strength:.75,...f}],m=o.querySelector(`[data-hero-clock]`),h=o.closest(`[data-progress]`),g=0,_=new Float32Array([1,1,1]),v={x0:0,x1:0,y0:0,y1:0},y=()=>{let e=o.getBoundingClientRect(),t=Math.max(.55,Math.min(1,e.width/1440)),n=o.querySelector(`.hero__hud`)?.getBoundingClientRect(),r=o.querySelector(`.hero__kicker`)?.getBoundingClientRect(),i=Math.min(72,e.width*.16);v.x0=i,v.x1=e.width-i,v.y0=(n?n.bottom-e.top:e.height*.14)+56,v.y1=(r?r.top-e.top:e.height*.45)-64,v.y1<v.y0+40&&(v.y1=v.y0+40),p.forEach((n,r)=>{let i=n.el();if(!i){n.x=n.y=-9999;return}let a=i.getBoundingClientRect();n.x=a.left-e.left+a.width/2,n.y=a.top-e.top+a.height*(r<2?.55:.5),n.radius=r<2?Math.max(a.height*.8,64):110*t,_[r]=r<2?Math.max(1,Math.min(3.4,a.width*.45/n.radius)):1.6})},b=t(),x=!0,S=performance.now(),C=!1,w=()=>{C||(C=!0,S=performance.now(),y(),k())},T=0,E=()=>{m&&(clearInterval(T),x&&!document.hidden&&b&&(T=window.setInterval(()=>{let e=(performance.now()-S)/1e3,t=String(Math.floor(e/60)%100).padStart(2,`0`),n=(e%60).toFixed(1).padStart(4,`0`);m.textContent=`${t}:${n}`},100)))},D=s.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`low-power`}),O=()=>{};D&&(O=j(D));function k(){O(),E()}new ResizeObserver(()=>{y(),k()}).observe(o),new IntersectionObserver(([e])=>{x=e.isIntersecting,k()}).observe(o),document.addEventListener(`visibilitychange`,k),e(e=>{b=e,k()}),document.fonts?.ready.then(()=>{y(),k()});let A=document.documentElement;if(A.classList.contains(`fonts-ready`))w();else{let e=new MutationObserver(()=>{A.classList.contains(`fonts-ready`)&&(e.disconnect(),w())});e.observe(A,{attributes:!0,attributeFilter:[`class`]})}function j(e){let t=(t,n)=>{let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.warn(`[attention]`,e.getShaderInfoLog(r)),null)},c=t(e.VERTEX_SHADER,i),l=t(e.FRAGMENT_SHADER,a);if(!c||!l)return()=>{};let u=e.createProgram();if(e.attachShader(u,c),e.attachShader(u,l),e.linkProgram(u),!e.getProgramParameter(u,e.LINK_STATUS))return()=>{};e.useProgram(u),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let d=e.getAttribLocation(u,`p`);e.enableVertexAttribArray(d),e.vertexAttribPointer(d,2,e.FLOAT,!1,0,0);let f=e.getUniformLocation(u,`uRes`),m=e.getUniformLocation(u,`uTime`),y=e.getUniformLocation(u,`uScale`),w=e.getUniformLocation(u,`uPts`),T=e.getUniformLocation(u,`uMouse`),E=e.getUniformLocation(u,`uAsp`),D=e.getUniformLocation(u,`uHeat`),O=e.getUniformLocation(u,`uTrail`),k=e.getUniformLocation(u,`uPulse`),A=new Float32Array(15).fill(-9999),j={x:-9999,y:-9999,age:1},M=1,N=matchMedia(`(pointer: coarse)`).matches,P=()=>{let t=o.getBoundingClientRect();M=Math.min(devicePixelRatio||1,N?1:1.5),s.width=Math.round(t.width*M),s.height=Math.round(t.height*M),e.viewport(0,0,s.width,s.height)},F={x:-9999,y:-9999,z:0,target:0,tx:-9999,ty:-9999,last:0},I=N||matchMedia(`(hover: none)`).matches,L=e=>{let t=Math.sin(e*12.9898)*43758.5453;return t-Math.floor(t)},R=e=>{let t=Math.floor(e/1.9),n=t%2?.52+L(t)*.48:L(t)*.46;F.tx=v.x0+(v.x1-v.x0)*n+Math.sin(e*1.3)*7,F.ty=v.y0+(v.y1-v.y0)*L(t+.37)+Math.cos(e*1.1)*6,F.x<-999&&(F.x=F.tx,F.y=F.ty),F.target=.6};o.addEventListener(`pointermove`,e=>{let t=o.getBoundingClientRect();F.tx=e.clientX-t.left,F.ty=e.clientY-t.top,F.x<-999&&(F.x=F.tx,F.y=F.ty),F.target=.8,F.last=performance.now(),G()}),o.addEventListener(`pointerleave`,()=>F.target=0),o.addEventListener(`pointerdown`,e=>{let t=o.getBoundingClientRect();j.x=e.clientX-t.left,j.y=e.clientY-t.top,j.age=0,e.pointerType===`touch`&&(F.tx=j.x,F.ty=j.y,F.target=.8,F.last=performance.now()),G()});let z=0,B=performance.now(),V=new Float32Array(12),H=t=>{let n=(t-S)/1e3,r=Math.min(.05,Math.max(0,(t-B)/1e3));B=t,p.forEach((e,t)=>{let r=1-(1-(C?b?Math.min(1,Math.max(0,(n-e.at)/e.dur)):1:0))**3;e.z=e.strength*r*(b?1+Math.sin(n*.6+t*1.7)*.06:1),V.set([e.x,e.y,e.z,e.radius],t*4)}),t-F.last>1800&&(I&&b&&C&&n>.9?R(n):F.target=Math.max(0,F.target-r*.4)),F.x+=(F.tx-F.x)*Math.min(1,r*5),F.y+=(F.ty-F.y)*Math.min(1,r*5),F.z+=(F.target-F.z)*Math.min(1,r*2.5),e.uniform2f(f,s.width,s.height),e.uniform1f(y,M),e.uniform1f(m,b?n:0),e.uniform4fv(w,V),e.uniform3f(T,F.x,F.y,F.z),e.uniform1fv(E,_),e.uniform1f(D,g);for(let e=0;e<5;e++){let t=e?A[(e-1)*3]:F.x,n=e?A[(e-1)*3+1]:F.y;A[e*3]<-999&&(A[e*3]=t,A[e*3+1]=n);let i=Math.min(1,r*(3.4-e*.5));A[e*3]+=(t-A[e*3])*i,A[e*3+1]+=(n-A[e*3+1])*i,A[e*3+2]=F.z*(.42-e*.07)}e.uniform3fv(O,A),j.age<1&&(j.age=Math.min(1,j.age+r/1.3)),e.uniform4f(k,j.x,j.y,j.age,+!!b),e.drawArrays(e.TRIANGLES,0,3)},U=0,W=e=>{if(z=0,!x||document.hidden)return;let t=e-S>5e3&&F.target===0&&F.z<.02&&j.age>=1,n=N?t?66:e-S>5e3?41:32:t?50:0;n&&e-U<n||(U=e,H(e)),b&&(z=requestAnimationFrame(W))},G=()=>{!z&&x&&!document.hidden&&(z=requestAnimationFrame(W))};return h&&!n()&&r(()=>{let e=h.getBoundingClientRect(),t=e.height-innerHeight,n=t>0?Math.max(0,Math.min(1,-e.top/t)):0;Math.abs(n-g)>.001&&(g=n,!z&&x&&H(performance.now()))}),P(),new ResizeObserver(()=>{P(),H(performance.now())}).observe(o),H(performance.now()),o.classList.add(`has-map`),G}}export{o as initAttention};