import { motionAllowed, onMotionChange } from './prefs';
import { ensure, track } from './geom';
import { onScroll } from './smooth';

/**
 * Hero background — "topography of attention".
 * A heat field (where people look) rendered as a contour map: filled bands from ink to brand red
 * plus fine isolines. Peaks grow over the headline and the CTA in reading order (an eye-tracking
 * gaze), the visitor's pointer raises its own hill, and the terrain drifts slowly. On touch screens,
 * where there is no pointer, a fixation of its own scans the open field above the headline — the
 * map plays like a recording — and a finger on the map takes it over.
 * Scrolling overheats the map: attention pools around the accent word and spreads until the
 * whole screen is brand red — the hand-off into the red "Why BUTTON" section.
 * WebGL2, one full-screen triangle; sleeps off-screen; static frame for reduced motion.
 */
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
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
  const pin = hero.closest<HTMLElement>('[data-progress]');
  let heat = 0;
  const asp = new Float32Array([1, 1, 1]);
  // the open field above the headline (hero-relative px), where the touch-screen gaze wanders
  const field = { x0: 0, x1: 0, y0: 0, y1: 0 };

  const measure = () => {
    const hr = hero.getBoundingClientRect();
    const k = Math.max(0.55, Math.min(1, hr.width / 1440));
    const hud = hero.querySelector<HTMLElement>('.hero__hud')?.getBoundingClientRect();
    const kick = hero.querySelector<HTMLElement>('.hero__kicker')?.getBoundingClientRect();
    const pad = Math.min(72, hr.width * 0.16);
    field.x0 = pad;
    field.x1 = hr.width - pad;
    field.y0 = (hud ? hud.bottom - hr.top : hr.height * 0.14) + 56;
    field.y1 = (kick ? kick.top - hr.top : hr.height * 0.45) - 64;
    if (field.y1 < field.y0 + 40) field.y1 = field.y0 + 40;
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
    const uHeat = gl.getUniformLocation(prog, 'uHeat');
    const uTrail = gl.getUniformLocation(prog, 'uTrail');
    const uPulse = gl.getUniformLocation(prog, 'uPulse');
    const trail = new Float32Array(15).fill(-9999);
    const pulse = { x: -9999, y: -9999, age: 1 };

    let scale = 1;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const size = () => {
      const hr = hero!.getBoundingClientRect();
      // Touch screens: the full-screen shader is drawn at CSS resolution — the map is soft by
      // nature, and a phone GPU gets a quarter of the pixels it would shade at device resolution.
      scale = Math.min(devicePixelRatio || 1, coarse ? 1 : 1.5);
      canvas!.width = Math.round(hr.width * scale);
      canvas!.height = Math.round(hr.height * scale);
      gl.viewport(0, 0, canvas!.width, canvas!.height);
    };

    const mouse = { x: -9999, y: -9999, z: 0, target: 0, tx: -9999, ty: -9999, last: 0 };
    const auto = coarse || matchMedia('(hover: none)').matches;
    const rnd = (n: number) => {
      const v = Math.sin(n * 12.9898) * 43758.5453;
      return v - Math.floor(v);
    };
    // one fixation every 1.9 s, alternating sides like reading; a slow drift inside each one
    const gaze = (t: number) => {
      const n = Math.floor(t / 1.9);
      const side = n % 2 ? 0.52 + rnd(n) * 0.48 : rnd(n) * 0.46;
      mouse.tx = field.x0 + (field.x1 - field.x0) * side + Math.sin(t * 1.3) * 7;
      mouse.ty = field.y0 + (field.y1 - field.y0) * rnd(n + 0.37) + Math.cos(t * 1.1) * 6;
      if (mouse.x < -999) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.target = 0.6;
    };
    hero!.addEventListener('pointermove', (e) => {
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
    hero!.addEventListener('pointerdown', (e) => {
      const r = hero!.getBoundingClientRect();
      pulse.x = e.clientX - r.left;
      pulse.y = e.clientY - r.top;
      pulse.age = 0;
      if (e.pointerType === 'touch') {
        mouse.tx = pulse.x;
        mouse.ty = pulse.y;
        mouse.target = 0.8;
        mouse.last = performance.now();
      }
      wakeMap();
    });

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
      if (now - mouse.last > 1800) {
        if (auto && animate && started && t > 0.9) gaze(t);
        else mouse.target = Math.max(0, mouse.target - dt * 0.4);
      }
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 5);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 5);
      mouse.z += (mouse.target - mouse.z) * Math.min(1, dt * 2.5);
      gl.uniform2f(uRes, canvas!.width, canvas!.height);
      gl.uniform1f(uScale, scale);
      gl.uniform1f(uTime, animate ? t : 0);
      gl.uniform4fv(uPts, pts);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.z);
      gl.uniform1fv(uAsp, asp);
      gl.uniform1f(uHeat, heat);
      // each trail point chases the one before it, slower and cooler down the chain
      for (let i = 0; i < 5; i++) {
        const lx = i ? trail[(i - 1) * 3] : mouse.x;
        const ly = i ? trail[(i - 1) * 3 + 1] : mouse.y;
        if (trail[i * 3] < -999) {
          trail[i * 3] = lx;
          trail[i * 3 + 1] = ly;
        }
        const k = Math.min(1, dt * (3.4 - i * 0.5));
        trail[i * 3] += (lx - trail[i * 3]) * k;
        trail[i * 3 + 1] += (ly - trail[i * 3 + 1]) * k;
        trail[i * 3 + 2] = mouse.z * (0.42 - i * 0.07);
      }
      gl.uniform3fv(uTrail, trail);
      if (pulse.age < 1) pulse.age = Math.min(1, pulse.age + dt / 1.3);
      gl.uniform4f(uPulse, pulse.x, pulse.y, pulse.age, animate ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // After the intro, with no pointer on the map, only the slow "breathing" moves:
    // 20 fps is visually identical and costs a third of the GPU time.
    let lastDraw = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const idle = now - t0 > 5000 && mouse.target === 0 && mouse.z < 0.02 && pulse.age >= 1;
      // phones: 30 fps for the intro, then 24 while the gaze wanders — the scroll thread gets the rest
      const gap = coarse ? (idle ? 66 : now - t0 > 5000 ? 41 : 32) : idle ? 50 : 0;
      if (gap && now - lastDraw < gap) {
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

    // scroll progress through the pinned hero drives the heat
    if (pin) {
      const box = track(pin);
      onScroll((y) => {
        ensure();
        const total = box.height - innerHeight;
        const h = total > 0 ? Math.max(0, Math.min(1, (y - box.top) / total)) : 0;
        if (Math.abs(h - heat) > 0.001) {
          heat = h;
          // drawn in the scroll frame itself, so the overheating follows the finger exactly
          // (the idle loop runs at a lower rate and would make it step)
          if (visible) {
            lastDraw = performance.now();
            draw(lastDraw);
          }
        }
      });
    }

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
