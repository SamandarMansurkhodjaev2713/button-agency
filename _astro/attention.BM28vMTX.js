import{i as e,r as t}from"./prefs.CwPEg1v0.js";import{l as n,r,s as i}from"./smooth.DLdrYwIR.js";var a=`#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`,o=`#version 300 es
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
}`;function s(){let s=document.querySelector(`[data-attention]`),c=s?.querySelector(`[data-heat]`);if(!s||!c)return;let l=()=>[...s.querySelectorAll(`.hero__display .w`)],u=()=>{let e=[...s.querySelectorAll(`.hero__display .line`)],t=e[e.length-1];return t?.querySelector(`em .w`)??t?.querySelector(`.w:last-child`)??null},d=e=>e&&e.getClientRects().length&&e.offsetWidth?e:null,f=()=>d(s.querySelector(`[data-gaze-target="cta"]`))??d(s.querySelector(`.hero__proof li:nth-child(2) .hero__proof-value`)),p={radius:0,x:-9999,y:-9999,z:0},m=[{el:()=>l()[0]??null,at:.5,dur:1.4,strength:1,...p},{el:u,at:1.5,dur:1.6,strength:1.1,...p},{el:f,at:2.6,dur:1.4,strength:.75,...p}],h=s.querySelector(`[data-hero-clock]`),g=s.closest(`[data-progress]`),_=0,v=new Float32Array([1,1,1]),y={x0:0,x1:0,y0:0,y1:0},b=()=>{let e=s.getBoundingClientRect(),t=Math.max(.55,Math.min(1,e.width/1440)),n=s.querySelector(`.hero__hud`)?.getBoundingClientRect(),r=s.querySelector(`.hero__kicker`)?.getBoundingClientRect(),i=Math.min(72,e.width*.16);y.x0=i,y.x1=e.width-i,y.y0=(n?n.bottom-e.top:e.height*.14)+56,y.y1=(r?r.top-e.top:e.height*.45)-64,y.y1<y.y0+40&&(y.y1=y.y0+40),m.forEach((n,r)=>{let i=n.el();if(!i){n.x=n.y=-9999;return}let a=i.getBoundingClientRect();n.x=a.left-e.left+a.width/2,n.y=a.top-e.top+a.height*(r<2?.55:.5),n.radius=r<2?Math.max(a.height*.8,64):110*t,v[r]=r<2?Math.max(1,Math.min(3.4,a.width*.45/n.radius)):1.6})},x=t(),S=!0,C=performance.now(),w=!1,T=()=>{w||(w=!0,C=performance.now(),b(),A())},E=0,D=()=>{h&&(clearInterval(E),S&&!document.hidden&&x&&(E=window.setInterval(()=>{let e=(performance.now()-C)/1e3,t=String(Math.floor(e/60)%100).padStart(2,`0`),n=(e%60).toFixed(1).padStart(4,`0`);h.textContent=`${t}:${n}`},100)))},O=c.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`low-power`}),k=()=>{};O&&(k=M(O));function A(){k(),D()}new ResizeObserver(()=>{b(),A()}).observe(s),new IntersectionObserver(([e])=>{S=e.isIntersecting,A()}).observe(s),document.addEventListener(`visibilitychange`,A),e(e=>{x=e,A()}),document.fonts?.ready.then(()=>{b(),A()});let j=document.documentElement;if(j.classList.contains(`fonts-ready`))T();else{let e=new MutationObserver(()=>{j.classList.contains(`fonts-ready`)&&(e.disconnect(),T())});e.observe(j,{attributes:!0,attributeFilter:[`class`]})}function M(e){let t=(t,n)=>{let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.warn(`[attention]`,e.getShaderInfoLog(r)),null)},l=t(e.VERTEX_SHADER,a),u=t(e.FRAGMENT_SHADER,o);if(!l||!u)return()=>{};let d=e.createProgram();if(e.attachShader(d,l),e.attachShader(d,u),e.linkProgram(d),!e.getProgramParameter(d,e.LINK_STATUS))return()=>{};e.useProgram(d),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let f=e.getAttribLocation(d,`p`);e.enableVertexAttribArray(f),e.vertexAttribPointer(f,2,e.FLOAT,!1,0,0);let p=e.getUniformLocation(d,`uRes`),h=e.getUniformLocation(d,`uTime`),b=e.getUniformLocation(d,`uScale`),T=e.getUniformLocation(d,`uPts`),E=e.getUniformLocation(d,`uMouse`),D=e.getUniformLocation(d,`uAsp`),O=e.getUniformLocation(d,`uHeat`),k=e.getUniformLocation(d,`uTrail`),A=e.getUniformLocation(d,`uPulse`),j=new Float32Array(15).fill(-9999),M={x:-9999,y:-9999,age:1},N=1,P=matchMedia(`(pointer: coarse)`).matches,F=()=>{let t=s.getBoundingClientRect();N=Math.min(devicePixelRatio||1,P?1:1.5),c.width=Math.round(t.width*N),c.height=Math.round(t.height*N),e.viewport(0,0,c.width,c.height)},I={x:-9999,y:-9999,z:0,target:0,tx:-9999,ty:-9999,last:0},L=P||matchMedia(`(hover: none)`).matches,R=e=>{let t=Math.sin(e*12.9898)*43758.5453;return t-Math.floor(t)},z=e=>{let t=Math.floor(e/1.9),n=t%2?.52+R(t)*.48:R(t)*.46;I.tx=y.x0+(y.x1-y.x0)*n+Math.sin(e*1.3)*7,I.ty=y.y0+(y.y1-y.y0)*R(t+.37)+Math.cos(e*1.1)*6,I.x<-999&&(I.x=I.tx,I.y=I.ty),I.target=.6};s.addEventListener(`pointermove`,e=>{let t=s.getBoundingClientRect();I.tx=e.clientX-t.left,I.ty=e.clientY-t.top,I.x<-999&&(I.x=I.tx,I.y=I.ty),I.target=.8,I.last=performance.now(),K()}),s.addEventListener(`pointerleave`,()=>I.target=0),s.addEventListener(`pointerdown`,e=>{let t=s.getBoundingClientRect();M.x=e.clientX-t.left,M.y=e.clientY-t.top,M.age=0,e.pointerType===`touch`&&(I.tx=M.x,I.ty=M.y,I.target=.8,I.last=performance.now()),K()});let B=0,V=performance.now(),H=new Float32Array(12),U=t=>{let n=(t-C)/1e3,r=Math.min(.05,Math.max(0,(t-V)/1e3));V=t,m.forEach((e,t)=>{let r=1-(1-(w?x?Math.min(1,Math.max(0,(n-e.at)/e.dur)):1:0))**3;e.z=e.strength*r*(x?1+Math.sin(n*.6+t*1.7)*.06:1),H.set([e.x,e.y,e.z,e.radius],t*4)}),t-I.last>1800&&(L&&x&&w&&n>.9?z(n):I.target=Math.max(0,I.target-r*.4)),I.x+=(I.tx-I.x)*Math.min(1,r*5),I.y+=(I.ty-I.y)*Math.min(1,r*5),I.z+=(I.target-I.z)*Math.min(1,r*2.5),e.uniform2f(p,c.width,c.height),e.uniform1f(b,N),e.uniform1f(h,x?n:0),e.uniform4fv(T,H),e.uniform3f(E,I.x,I.y,I.z),e.uniform1fv(D,v),e.uniform1f(O,_);for(let e=0;e<5;e++){let t=e?j[(e-1)*3]:I.x,n=e?j[(e-1)*3+1]:I.y;j[e*3]<-999&&(j[e*3]=t,j[e*3+1]=n);let i=Math.min(1,r*(3.4-e*.5));j[e*3]+=(t-j[e*3])*i,j[e*3+1]+=(n-j[e*3+1])*i,j[e*3+2]=I.z*(.42-e*.07)}e.uniform3fv(k,j),M.age<1&&(M.age=Math.min(1,M.age+r/1.3)),e.uniform4f(A,M.x,M.y,M.age,+!!x),e.drawArrays(e.TRIANGLES,0,3)},W=0,G=e=>{if(B=0,!S||document.hidden)return;let t=e-C>5e3&&I.target===0&&I.z<.02&&M.age>=1,n=P?t?66:e-C>5e3?41:32:t?50:0;n&&e-W<n||(W=e,U(e)),x&&(B=requestAnimationFrame(G))},K=()=>{!B&&S&&!document.hidden&&(B=requestAnimationFrame(G))};if(g){let e=n(g);r(t=>{i();let n=e.height-innerHeight,r=n>0?Math.max(0,Math.min(1,(t-e.top)/n)):0;Math.abs(r-_)>.001&&(_=r,S&&(W=performance.now(),U(W)))})}return F(),new ResizeObserver(()=>{F(),U(performance.now())}).observe(s),U(performance.now()),s.classList.add(`has-map`),K}}export{s as initAttention};