import { motionAllowed, onMotionChange } from './prefs';

/**
 * Hero background — "topography of attention".
 * A heat field (where people look) rendered as a contour map: filled bands from paper to brand red
 * plus fine isolines. Peaks grow over the headline and the CTA in reading order (an eye-tracking
 * gaze), the visitor's pointer raises its own hill, and the terrain drifts slowly.
 * WebGL2, one full-screen triangle; sleeps off-screen; static frame for reduced motion.
 */
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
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
}`;

type Fix = {
  el: () => HTMLElement | null;
  at: number;
  dur: number;
  strength: number;
  radius: number;
  x: number;
  y: number;
  z: number;
};

export function initAttention() {
  const hero = document.querySelector<HTMLElement>('[data-attention]');
  const canvas = hero?.querySelector<HTMLCanvasElement>('[data-heat]');
  if (!hero || !canvas) return;

  // ── fixations: headline → accent word → proof / link (works with or without WebGL) ──
  const words = () => [...hero.querySelectorAll<HTMLElement>('.hero__display .w')];
  const accent = () => {
    const lines = [...hero.querySelectorAll<HTMLElement>('.hero__display .line')];
    const last = lines[lines.length - 1];
    return last?.querySelector<HTMLElement>('em .w') ?? last?.querySelector<HTMLElement>('.w:last-child') ?? null;
  };
  const visibleEl = (el: HTMLElement | null) => (el && el.getClientRects().length && el.offsetWidth ? el : null);
  const third = () =>
    visibleEl(hero.querySelector<HTMLElement>('[data-gaze-target="cta"]')) ??
    visibleEl(hero.querySelector<HTMLElement>('.hero__proof li:nth-child(2) .hero__proof-value'));
  const blank = { radius: 0, x: -9999, y: -9999, z: 0 };
  const fixes: Fix[] = [
    { el: () => words()[0] ?? null, at: 0.5, dur: 1.4, strength: 1.0, ...blank },
    { el: accent, at: 1.5, dur: 1.6, strength: 1.1, ...blank },
    { el: third, at: 2.6, dur: 1.4, strength: 0.75, ...blank },
  ];
  const clock = hero.querySelector<HTMLElement>('[data-hero-clock]');
  const asp = new Float32Array([1, 1, 1]);

  const measure = () => {
    const hr = hero.getBoundingClientRect();
    const k = Math.max(0.55, Math.min(1, hr.width / 1440));
    fixes.forEach((f, i) => {
      const el = f.el();
      if (!el) {
        f.x = f.y = -9999;
        return;
      }
      const r = el.getBoundingClientRect();
      f.x = r.left - hr.left + r.width / 2;
      f.y = r.top - hr.top + r.height * (i < 2 ? 0.55 : 0.5);
      // radius follows the type height; the ellipse is stretched along the word
      f.radius = i < 2 ? Math.max(r.height * 0.8, 64) : 110 * k;
      asp[i] = i < 2 ? Math.max(1, Math.min(3.4, (r.width * 0.45) / f.radius)) : 1.6;
    });
  };

  let animate = motionAllowed();
  let visible = true;
  let t0 = performance.now();
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    t0 = performance.now();
    measure();
    wakeAll();
  };

  // recording clock: mm:ss.d since the map started, ~10 fps, only while the hero is visible
  let clockTimer = 0;
  const runClock = () => {
    if (!clock) return;
    clearInterval(clockTimer);
    if (!visible || document.hidden || !animate) return;
    clockTimer = window.setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      const mm = String(Math.floor(s / 60) % 100).padStart(2, '0');
      const ss = (s % 60).toFixed(1).padStart(4, '0');
      clock.textContent = `${mm}:${ss}`;
    }, 100);
  };

  // ── WebGL map (optional) ──
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  let wake = () => {};
  if (gl) wake = initMap(gl);

  function wakeAll() {
    wake();
    runClock();
  }

  new ResizeObserver(() => {
    measure();
    wakeAll();
  }).observe(hero);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wakeAll();
  }).observe(hero);
  document.addEventListener('visibilitychange', wakeAll);
  onMotionChange((a) => {
    animate = a;
    wakeAll();
  });
  document.fonts?.ready.then(() => {
    measure();
    wakeAll();
  });

  const html = document.documentElement;
  if (html.classList.contains('fonts-ready')) start();
  else {
    const mo = new MutationObserver(() => {
      if (html.classList.contains('fonts-ready')) {
        mo.disconnect();
        start();
      }
    });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  }

  function initMap(gl: WebGL2RenderingContext) {
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('[attention]', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT),
      fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return () => {};
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uScale = gl.getUniformLocation(prog, 'uScale');
    const uPts = gl.getUniformLocation(prog, 'uPts');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uAsp = gl.getUniformLocation(prog, 'uAsp');

    let scale = 1;
    const size = () => {
      const hr = hero!.getBoundingClientRect();
      // Touch screens: fewer pixels for the full-screen shader; lines stay crisp enough at 1.25.
      scale = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.25 : 1.5);
      canvas!.width = Math.round(hr.width * scale);
      canvas!.height = Math.round(hr.height * scale);
      gl.viewport(0, 0, canvas!.width, canvas!.height);
    };

    const mouse = { x: -9999, y: -9999, z: 0, target: 0, tx: -9999, ty: -9999, last: 0 };
    hero!.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = hero!.getBoundingClientRect();
      mouse.tx = e.clientX - r.left;
      mouse.ty = e.clientY - r.top;
      if (mouse.x < -999) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.target = 0.8;
      mouse.last = performance.now();
      wakeMap();
    });
    hero!.addEventListener('pointerleave', () => (mouse.target = 0));

    let raf = 0;
    let last = performance.now();
    const pts = new Float32Array(12);
    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      fixes.forEach((f, i) => {
        const k = !started ? 0 : animate ? Math.min(1, Math.max(0, (t - f.at) / f.dur)) : 1;
        const e = 1 - Math.pow(1 - k, 3);
        f.z = f.strength * e * (animate ? 1 + Math.sin(t * 0.6 + i * 1.7) * 0.06 : 1);
        pts.set([f.x, f.y, f.z, f.radius], i * 4);
      });
      if (now - mouse.last > 1800) mouse.target = Math.max(0, mouse.target - dt * 0.4);
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 5);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 5);
      mouse.z += (mouse.target - mouse.z) * Math.min(1, dt * 2.5);
      gl.uniform2f(uRes, canvas!.width, canvas!.height);
      gl.uniform1f(uScale, scale);
      gl.uniform1f(uTime, animate ? t : 0);
      gl.uniform4fv(uPts, pts);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.z);
      gl.uniform1fv(uAsp, asp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // After the intro, with no pointer on the map, only the slow "breathing" moves:
    // 20 fps is visually identical and costs a third of the GPU time.
    let lastDraw = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const idle = now - t0 > 5000 && mouse.target === 0 && mouse.z < 0.02;
      if (idle && now - lastDraw < 50) {
        if (animate) raf = requestAnimationFrame(frame);
        return;
      }
      lastDraw = now;
      draw(now);
      if (animate) raf = requestAnimationFrame(frame);
    };
    const wakeMap = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    size();
    new ResizeObserver(() => {
      size();
      draw(performance.now());
    }).observe(hero!);
    draw(performance.now());
    hero!.classList.add('has-map');
    return wakeMap;
  }
}
