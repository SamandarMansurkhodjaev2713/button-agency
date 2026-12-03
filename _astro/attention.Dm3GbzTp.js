import{i as e,r as t}from"./prefs.CwPEg1v0.js";var n=`#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`,r=`#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uTime, uScale;
uniform vec4 uPts[3];   // xy (css px, top-left origin), z strength, w radius (px)
uniform vec3 uMouse;    // xy css px, z strength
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
  vec2 dm = px - uMouse.xy;
  f += uMouse.z * exp(-dot(dm, dm) / (190.0 * 190.0));

  // colour bands: paper → warm sand → coral → signal red. Capped below pure red so black
  // display type stays readable on the hottest spots.
  vec3 paper = vec3(0.945, 0.933, 0.906);
  vec3 sand  = vec3(0.985, 0.86, 0.78);
  vec3 coral = vec3(1.0, 0.56, 0.48);
  vec3 red   = vec3(1.0, 0.13, 0.27);
  float h = clamp(f, 0.0, 1.4);
  float band = floor(h * 9.0) / 9.0;
  float sh = mix(band, h, 0.3);
  vec3 col = mix(paper, sand, smoothstep(0.08, 0.42, sh));
  col = mix(col, coral, smoothstep(0.4, 0.85, sh) * 0.85);
  col = mix(col, red, smoothstep(0.85, 1.25, sh) * 0.62);

  // isolines (anti-aliased with screen-space derivatives)
  float v = f * 9.0;
  float w = max(fwidth(v), 1e-4);
  float dist = abs(fract(v) - 0.5);            // 0.5 on the line… flip so 0 is on the line
  dist = 0.5 - dist;
  float line = 1.0 - smoothstep(0.0, 1.2 * w, dist);
  float lineA = line * mix(0.14, 0.5, smoothstep(0.25, 1.0, h));
  vec3 lineCol = mix(vec3(0.05), vec3(0.72, 0.0, 0.17), smoothstep(0.35, 0.9, h));
  col = mix(col, lineCol, lineA);

  // fade into paper at the bottom edge so the section joins the page seamlessly
  float edge = smoothstep(0.0, 0.1, gl_FragCoord.y / uRes.y);
  col = mix(paper, col, edge);

  o = vec4(col, 1.0);
}`;function i(){let i=document.querySelector(`[data-attention]`),a=i?.querySelector(`[data-heat]`);if(!i||!a)return;let o=()=>[...i.querySelectorAll(`.hero__display .w`)],s=()=>{let e=[...i.querySelectorAll(`.hero__display .line`)],t=e[e.length-1];return t?.querySelector(`em .w`)??t?.querySelector(`.w:last-child`)??null},c=e=>e&&e.getClientRects().length&&e.offsetWidth?e:null,l=()=>c(i.querySelector(`[data-gaze-target="cta"]`))??c(i.querySelector(`.hero__proof li:nth-child(2) .hero__proof-value`)),u={radius:0,x:-9999,y:-9999,z:0},d=[{el:()=>o()[0]??null,at:.5,dur:1.4,strength:1,...u},{el:s,at:1.5,dur:1.6,strength:1.1,...u},{el:l,at:2.6,dur:1.4,strength:.75,...u}],f=i.querySelector(`[data-hero-clock]`),p=new Float32Array([1,1,1]),m=()=>{let e=i.getBoundingClientRect(),t=Math.max(.55,Math.min(1,e.width/1440));d.forEach((n,r)=>{let i=n.el();if(!i){n.x=n.y=-9999;return}let a=i.getBoundingClientRect();n.x=a.left-e.left+a.width/2,n.y=a.top-e.top+a.height*(r<2?.55:.5),n.radius=r<2?Math.max(a.height*.8,64):110*t,p[r]=r<2?Math.max(1,Math.min(3.4,a.width*.45/n.radius)):1.6})},h=t(),g=!0,_=performance.now(),v=!1,y=()=>{v||(v=!0,_=performance.now(),m(),w())},b=0,x=()=>{f&&(clearInterval(b),g&&!document.hidden&&h&&(b=window.setInterval(()=>{let e=(performance.now()-_)/1e3,t=String(Math.floor(e/60)%100).padStart(2,`0`),n=(e%60).toFixed(1).padStart(4,`0`);f.textContent=`${t}:${n}`},100)))},S=a.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`low-power`}),C=()=>{};S&&(C=E(S));function w(){C(),x()}new ResizeObserver(()=>{m(),w()}).observe(i),new IntersectionObserver(([e])=>{g=e.isIntersecting,w()}).observe(i),document.addEventListener(`visibilitychange`,w),e(e=>{h=e,w()}),document.fonts?.ready.then(()=>{m(),w()});let T=document.documentElement;if(T.classList.contains(`fonts-ready`))y();else{let e=new MutationObserver(()=>{T.classList.contains(`fonts-ready`)&&(e.disconnect(),y())});e.observe(T,{attributes:!0,attributeFilter:[`class`]})}function E(e){let t=(t,n)=>{let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.warn(`[attention]`,e.getShaderInfoLog(r)),null)},o=t(e.VERTEX_SHADER,n),s=t(e.FRAGMENT_SHADER,r);if(!o||!s)return()=>{};let c=e.createProgram();if(e.attachShader(c,o),e.attachShader(c,s),e.linkProgram(c),!e.getProgramParameter(c,e.LINK_STATUS))return()=>{};e.useProgram(c),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let l=e.getAttribLocation(c,`p`);e.enableVertexAttribArray(l),e.vertexAttribPointer(l,2,e.FLOAT,!1,0,0);let u=e.getUniformLocation(c,`uRes`),f=e.getUniformLocation(c,`uTime`),m=e.getUniformLocation(c,`uScale`),y=e.getUniformLocation(c,`uPts`),b=e.getUniformLocation(c,`uMouse`),x=e.getUniformLocation(c,`uAsp`),S=1,C=()=>{let t=i.getBoundingClientRect();S=Math.min(devicePixelRatio||1,matchMedia(`(pointer: coarse)`).matches?1.25:1.5),a.width=Math.round(t.width*S),a.height=Math.round(t.height*S),e.viewport(0,0,a.width,a.height)},w={x:-9999,y:-9999,z:0,target:0,tx:-9999,ty:-9999,last:0};i.addEventListener(`pointermove`,e=>{if(e.pointerType===`touch`)return;let t=i.getBoundingClientRect();w.tx=e.clientX-t.left,w.ty=e.clientY-t.top,w.x<-999&&(w.x=w.tx,w.y=w.ty),w.target=.8,w.last=performance.now(),j()}),i.addEventListener(`pointerleave`,()=>w.target=0);let T=0,E=performance.now(),D=new Float32Array(12),O=t=>{let n=(t-_)/1e3,r=Math.min(.05,Math.max(0,(t-E)/1e3));E=t,d.forEach((e,t)=>{let r=1-(1-(v?h?Math.min(1,Math.max(0,(n-e.at)/e.dur)):1:0))**3;e.z=e.strength*r*(h?1+Math.sin(n*.6+t*1.7)*.06:1),D.set([e.x,e.y,e.z,e.radius],t*4)}),t-w.last>1800&&(w.target=Math.max(0,w.target-r*.4)),w.x+=(w.tx-w.x)*Math.min(1,r*5),w.y+=(w.ty-w.y)*Math.min(1,r*5),w.z+=(w.target-w.z)*Math.min(1,r*2.5),e.uniform2f(u,a.width,a.height),e.uniform1f(m,S),e.uniform1f(f,h?n:0),e.uniform4fv(y,D),e.uniform3f(b,w.x,w.y,w.z),e.uniform1fv(x,p),e.drawArrays(e.TRIANGLES,0,3)},k=0,A=e=>{T=0,g&&!document.hidden&&(e-_>5e3&&w.target===0&&w.z<.02&&e-k<50||(k=e,O(e)),h&&(T=requestAnimationFrame(A)))},j=()=>{!T&&g&&!document.hidden&&(T=requestAnimationFrame(A))};return C(),new ResizeObserver(()=>{C(),O(performance.now())}).observe(i),O(performance.now()),i.classList.add(`has-map`),j}}export{i as initAttention};