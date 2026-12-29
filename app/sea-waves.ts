/**
 * The top of the sea: rolling swell seen from the side, four rows deep, with
 * sharp crests, light through the thin water and foam. Above the water the
 * canvas is clear, so the page shows behind the waves.
 */
import { program } from "./sea-scene";

const VERTEX = `#version 300 es
in vec2 a;
out vec2 uv;
void main() { uv = a; gl_Position = vec4(a * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform float t, wide, pixel;
uniform vec3 deep;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) { return .5 * noise(p) + .3 * noise(p * 2.1 + 7.) + .2 * noise(p * 4.3 + 3.); }
// Long flat troughs and narrow crests that lean the way they travel.
float crest(float phase, float sharp) {
  float s = sin(phase * .5 + .22 * sin(phase));
  return pow(max(0., 1. - sqrt(s * s + .012)), sharp);
}
float swell(float x, float row) {
  float go = t * (.62 + row * .13), at = x + row * 5.7;
  float set = .55 + .45 * sin(at * .55 - t * .21 + row);
  return .84 * crest(at * 1.55 - go * 1.7, 1.35) * set
       + .17 * crest(at * 4.1 - go * 2.6 + row, 1.2)
       + .02 * sin(at * 9. - go * 4.2);
}
void main() {
  vec3 c = vec3(0.);
  float cover = 0.;
  float x = uv.x * wide;
  for (int i = 0; i < 4; i++) {
    float row = float(i), near = row / 3.;
    float scale = mix(1.5, .8, near), high = mix(.42, .56, near);
    float px = x * scale;
    float s = swell(px, row);
    float top = mix(.52, .82, near) + .02 * sin(t * .5 + row * 2.) - s * high;
    float d = uv.y - top;
    float inside = smoothstep(0., pixel * 1.5, d);
    float slope = (swell(px + .02, row) - s) / .02;
    vec3 light = mix(vec3(.62, .85, .93), vec3(.28, .74, .84), near);
    vec3 body = mix(vec3(.36, .66, .82), deep, smoothstep(0., .9, near + .15));
    vec3 w = mix(light, body, smoothstep(0., mix(.16, .30, near), d + .03 * slope));
    // Streaks of reflected sky follow the wave face.
    float streak = fbm(vec2(px * 7. - t * .5, (d * 26.) + s * 5. + row * 9.));
    w += vec3(.16, .2, .2) * smoothstep(.56, .8, streak) * exp(-d * 7.);
    // Foam breaks on the high crests and slides down their back.
    float lace = fbm(vec2(px * 7. - t * .9, d * 30. - t * .45 + s * 6. + row * 5.));
    float breaking = smoothstep(.34, .7, s);
    float foam = breaking * smoothstep(.36, .56, lace + .3 * exp(-d * 30.)) * exp(-d * 11.);
    foam = max(foam, (.3 + .7 * breaking) * exp(-d / (pixel * 2.6)));
    w = mix(w, vec3(.97, .995, 1.), clamp(foam, 0., 1.) * mix(.75, .95, near));
    w = mix(w, deep, smoothstep(.86, 1., uv.y));
    c = mix(c, w, inside);
    cover = max(cover, inside);
  }
  color = vec4(c, cover);
}`;

/** Starts the waves and returns a function that stops them. */
export function startWaves(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) {
    canvas.hidden = true;
    return () => {};
  }
  const waves = program(gl, VERTEX, FRAGMENT);
  gl.useProgram(waves.result);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // The foot of the waves takes the footer's own top colour, so no seam shows.
  const rgb = getComputedStyle(canvas).color.match(/[\d.]+/g)!.map((part) => Number(part) / 255);
  gl.uniform3f(waves.at("deep"), rgb[0], rgb[1], rgb[2]);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let clock = 12;
  let last = 0;
  let frame = 0;
  let visible = false;

  const draw = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform1f(waves.at("t"), clock);
    gl.uniform1f(waves.at("wide"), width / height);
    gl.uniform1f(waves.at("pixel"), 1 / height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    canvas.dataset.ready = "true";
  };
  const tick = (now: number) => {
    frame = 0;
    if (!visible) return;
    clock += Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const watch = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return;
      if (still) draw();
      else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    { rootMargin: "200px" },
  );
  watch.observe(canvas);
  const resize = new ResizeObserver(() => {
    if (still) draw();
  });
  resize.observe(canvas);

  return () => {
    visible = false;
    cancelAnimationFrame(frame);
    watch.disconnect();
    resize.disconnect();
    gl.deleteProgram(waves.result);
  };
}
