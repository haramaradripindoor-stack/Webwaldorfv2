// WebGL2 port of Jitter SkSL "FBM Contour Rings" with crisp anti-aliased iso-contours.

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;

uniform float u_rings;
uniform float u_thickness;
uniform float u_radius;
uniform float u_seed;
uniform vec3 u_tint;
uniform vec3 u_bg;
uniform float u_scale;
uniform float u_speed;
uniform float u_fps;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float val = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 5; i++) {
    val += amp * snoise(p * freq);
    freq *= 2.0;
    amp *= 0.5;
  }
  return val;
}

void main() {
  vec2 localUv = vec2(v_uv.x, 1.0 - v_uv.y);
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 origin = vec2(0.5, 0.5) + u_pointer * 0.04;
  vec2 centered = localUv - origin;
  centered.x *= aspect;
  float r = length(centered);

  float fps = max(u_fps, 0.1);
  float tCont = u_time * u_speed;
  float t = (u_fps >= 59.0) ? tCont : floor(tCont * fps) / fps;

  vec2 drift = vec2(cos(t * 0.27) * 0.25, sin(t * 0.31) * 0.25);
  vec2 seedOffset = vec2(sin(u_seed * 12.9898) * 3.7, cos(u_seed * 78.233) * 5.3);
  float n = fbm((localUv + drift + seedOffset) * u_scale);

  float radius = clamp(u_radius, 0.05, 8.0);
  float field = (r / radius) + n * 0.18;
  float ringFreq = max(u_rings, 1.0);
  float phase = fract(field * ringFreq);
  float lineDist = abs(phase - 0.5) * 2.0;

  float halfWidth = clamp(u_thickness, 0.02, 0.96);
  float aa = max(fwidth(field * ringFreq) * 1.4, 0.04);
  float lineMask = 1.0 - smoothstep(halfWidth - aa, halfWidth + aa, lineDist);
  float circleMask = 1.0 - smoothstep(radius - 0.02, radius + 0.02, r);
  float mask = clamp(lineMask * circleMask, 0.0, 1.0);

  vec3 outRgb = mix(u_bg, u_tint, mask);
  fragColor = vec4(outRgb, 1.0);
}`;

function hexToRgb(hex) {
  const clean = String(hex || '#000000').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.slice(0, 6).padEnd(6, '0');
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const err = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`FbmContourRings shader error: ${err}`);
  }
  return s;
}

export function createFbmContourRings(root, initial) {
  let config = { ...initial };
  let dead = false;
  let raf = 0;
  let startTime = performance.now();
  let pointer = [0, 0];
  let targetPointer = [0, 0];

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;';
  root.appendChild(canvas);

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return { update() {}, destroy() { canvas.remove(); } };

  const prog = gl.createProgram();
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const locPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(locPos);
  gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

  const u = (n) => gl.getUniformLocation(prog, n);
  const locs = {
    res: u('u_res'),
    time: u('u_time'),
    pointer: u('u_pointer'),
    rings: u('u_rings'),
    thickness: u('u_thickness'),
    radius: u('u_radius'),
    seed: u('u_seed'),
    tint: u('u_tint'),
    bg: u('u_bg'),
    scale: u('u_scale'),
    speed: u('u_speed'),
    fps: u('u_fps'),
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(root.clientWidth * dpr));
    const h = Math.max(1, Math.floor(root.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function draw(now) {
    if (dead) return;
    resize();
    pointer[0] += (targetPointer[0] - pointer[0]) * 0.06;
    pointer[1] += (targetPointer[1] - pointer[1]) * 0.06;

    gl.useProgram(prog);
    const elapsed = (config.animate && !reducedMotion()) ? (now - startTime) * 0.001 : 0;
    gl.uniform2f(locs.res, canvas.width, canvas.height);
    gl.uniform1f(locs.time, elapsed);
    gl.uniform2f(locs.pointer, pointer[0], pointer[1]);
    gl.uniform1f(locs.rings, config.rings);
    gl.uniform1f(locs.thickness, config.thickness);
    gl.uniform1f(locs.radius, config.radius);
    gl.uniform1f(locs.seed, config.seed);
    gl.uniform3fv(locs.tint, hexToRgb(config.tint));
    gl.uniform3fv(locs.bg, hexToRgb(config.bgColor));
    gl.uniform1f(locs.scale, config.scale);
    gl.uniform1f(locs.speed, config.speed);
    gl.uniform1f(locs.fps, config.fps);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const onMove = (e) => {
    const r = root.getBoundingClientRect();
    if (!r.width || !r.height) return;
    targetPointer[0] = ((e.clientX - r.left) / r.width) * 2 - 1;
    targetPointer[1] = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  root.addEventListener('pointermove', onMove, { passive: true });
  const ro = new ResizeObserver(() => { if (!dead) draw(performance.now()); });
  ro.observe(root);

  function loop(now) {
    if (dead || !config.animate || reducedMotion()) {
      raf = 0;
      return;
    }
    if (!document.hidden) draw(now);
    raf = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (!dead && !raf && config.animate && !reducedMotion()) {
      raf = requestAnimationFrame(loop);
    }
  }

  draw(performance.now());
  startLoop();

  return {
    update(next) {
      config = { ...next };
      draw(performance.now());
      if (config.animate && !reducedMotion()) {
        startLoop();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    destroy() {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      root.removeEventListener('pointermove', onMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
