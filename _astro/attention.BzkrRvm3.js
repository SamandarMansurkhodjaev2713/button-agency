import{n as e,t}from"./Base.astro_astro_type_script_index_0_lang.BjB-K8wp.js";var n=`#version 300 es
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

  // colour bands: paper → blush → signal red (capped so black type stays readable)
  vec3 paper = vec3(0.945, 0.933, 0.906);
  vec3 blush = vec3(0.98, 0.80, 0.80);
  vec3 red   = vec3(1.0, 0.16, 0.30);
  float h = clamp(f, 0.0, 1.4);
  float band = floor(h * 8.0) / 8.0;
  float sh = mix(band, h, 0.35);
  vec3 col = mix(paper, blush, smoothstep(0.12, 0.6, sh));
  col = mix(col, red, smoothstep(0.7, 1.2, sh) * 0.55);

  // isolines (anti-aliased with screen-space derivatives)
  float v = f * 8.0;
  float w = max(fwidth(v), 1e-4);
  float dist = abs(fract(v) - 0.5);            // 0.5 on the line… flip so 0 is on the line
  dist = 0.5 - dist;
  float line = 1.0 - smoothstep(0.0, 1.2 * w, dist);
  float lineA = line * mix(0.12, 0.45, smoothstep(0.3, 1.0, h));
  vec3 lineCol = mix(vec3(0.05), vec3(0.72, 0.0, 0.17), smoothstep(0.35, 0.9, h));
  col = mix(col, lineCol, lineA);

  // fade into paper at the bottom edge so the section joins the page seamlessly
  float edge = smoothstep(0.0, 0.1, gl_FragCoord.y / uRes.y);
  col = mix(paper, col, edge);

  o = vec4(col, 1.0);
}`;function i(){let i=document.querySelector(`[data-attention]`),a=i?.querySelector(`[data-heat]`);if(!i||!a)return;let o=a.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`low-power`});if(!o)return;let s=(e,t)=>{let n=o.createShader(e);return o.shaderSource(n,t),o.compileShader(n),o.getShaderParameter(n,o.COMPILE_STATUS)?n:(console.warn(`[attention]`,o.getShaderInfoLog(n)),null)},c=s(o.VERTEX_SHADER,n),l=s(o.FRAGMENT_SHADER,r);if(!c||!l)return;let u=o.createProgram();if(o.attachShader(u,c),o.attachShader(u,l),o.linkProgram(u),!o.getProgramParameter(u,o.LINK_STATUS))return;o.useProgram(u),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW);let d=o.getAttribLocation(u,`p`);o.enableVertexAttribArray(d),o.vertexAttribPointer(d,2,o.FLOAT,!1,0,0);let f=o.getUniformLocation(u,`uRes`),p=o.getUniformLocation(u,`uTime`),m=o.getUniformLocation(u,`uScale`),h=o.getUniformLocation(u,`uPts`),g=o.getUniformLocation(u,`uMouse`),_=o.getUniformLocation(u,`uAsp`),v=new Float32Array([1,1,1]),y=()=>[...i.querySelectorAll(`.hero__display .w`)],b=[{el:()=>y()[0]??null,at:.9,dur:1.4,strength:.95,radius:0,x:-9999,y:-9999,z:0},{el:()=>{let e=[...i.querySelectorAll(`.hero__display .line`)],t=e[e.length-1];return t?.querySelector(`em .w`)??t?.querySelector(`.w:last-child`)??null},at:1.9,dur:1.6,strength:1.05,radius:0,x:-9999,y:-9999,z:0},{el:()=>i.querySelector(`[data-gaze-target="cta"]`),at:3,dur:1.4,strength:.7,radius:0,x:-9999,y:-9999,z:0}],x=1,S=()=>{let e=i.getBoundingClientRect();x=Math.min(devicePixelRatio||1,matchMedia(`(pointer: coarse)`).matches?1.25:1.5),a.width=Math.round(e.width*x),a.height=Math.round(e.height*x),o.viewport(0,0,a.width,a.height);let t=Math.max(.55,Math.min(1,e.width/1440));b.forEach((n,r)=>{let i=n.el();if(!i)return;let a=i.getBoundingClientRect();n.x=a.left-e.left+a.width/2,n.y=a.top-e.top+a.height*(r<2?.55:.5),n.radius=r<2?Math.max(a.height*.75,70):110*t,v[r]=r<2?Math.max(1,Math.min(3.2,a.width*.42/n.radius)):1.6})},C={x:-9999,y:-9999,z:0,target:0,tx:-9999,ty:-9999,last:0};i.addEventListener(`pointermove`,e=>{let t=i.getBoundingClientRect();C.tx=e.clientX-t.left,C.ty=e.clientY-t.top,C.x<-999&&(C.x=C.tx,C.y=C.ty),C.target=.8,C.last=performance.now(),N()}),i.addEventListener(`pointerleave`,()=>C.target=0);let w=t(),T=!0,E=0,D=performance.now(),O=D,k=new Float32Array(12),A=e=>{let t=(e-D)/1e3,n=Math.min(.05,Math.max(0,(e-O)/1e3));O=e,b.forEach((e,n)=>{let r=1-(1-(w?Math.min(1,Math.max(0,(t-e.at)/e.dur)):1))**3;e.z=e.strength*r*(w?1+Math.sin(t*.6+n*1.7)*.06:1),k.set([e.x,e.y,e.z,e.radius],n*4)}),e-C.last>1800&&(C.target=Math.max(0,C.target-n*.4)),C.x+=(C.tx-C.x)*Math.min(1,n*5),C.y+=(C.ty-C.y)*Math.min(1,n*5),C.z+=(C.target-C.z)*Math.min(1,n*2.5),o.uniform2f(f,a.width,a.height),o.uniform1f(m,x),o.uniform1f(p,w?t:0),o.uniform4fv(h,k),o.uniform3f(g,C.x,C.y,C.z),o.uniform1fv(_,v),o.drawArrays(o.TRIANGLES,0,3)},j=0,M=e=>{E=0,T&&!document.hidden&&(e-D>5e3&&C.target===0&&C.z<.02&&e-j<50||(j=e,A(e)),w&&(E=requestAnimationFrame(M)))},N=()=>{!E&&T&&!document.hidden&&(E=requestAnimationFrame(M))};S(),document.fonts?.ready.then(()=>{S(),A(performance.now()),N()}),new ResizeObserver(()=>{S(),A(performance.now()),N()}).observe(i),new IntersectionObserver(([e])=>{T=e.isIntersecting,N()}).observe(i),document.addEventListener(`visibilitychange`,N),e(e=>{w=e,N()}),A(performance.now()),i.classList.add(`has-map`),N()}export{i as initAttention};