/**
 * The living sea: photographs of real animals, corals and kelp, bent by a small
 * WebGL shader so that fish swim, jellyfish pulse and plants sway. Each picture
 * is drawn twice, first as a soft light around it and then as itself.
 */
import { startGlobe, startNetwork } from "./orbit";
import { startWaves } from "./sea-waves";

export type SeaKind = "hero" | "banner" | "footer" | "waves" | "globe" | "network";

type Move = "fish" | "jelly" | "plant" | "ray" | "still";

type Creature = {
  photo: string;
  move: Move;
  /** Width, as a share of the scene height. */
  size: number;
  /** Centre, 0 to 1 across and down. Swimmers only use y. */
  x: number;
  y: number;
  /** Scene heights travelled per second; negative swims to the left. */
  speed?: number;
  /** Seconds per beat. */
  beat?: number;
  /** Haze from distance, 0 near to 1 far. */
  far?: number;
  glow?: [number, number, number];
  /** Plants and corals: distance of the foot from the bottom, in scene heights. */
  foot?: number;
  mirror?: boolean;
  /** Leave out on narrow screens. */
  wide?: boolean;
  alpha?: number;
};

const CYAN: [number, number, number] = [0.1, 0.75, 1];
const TEAL: [number, number, number] = [0.05, 0.95, 0.75];
const VIOLET: [number, number, number] = [0.6, 0.25, 1];
const GOLD: [number, number, number] = [1, 0.55, 0.15];

const FOOTER: Creature[] = [
  { photo: "whaleshark", move: "fish", size: 0.9, x: 0.2, y: 0.36, speed: 0.045, beat: 6, far: 0.62, glow: CYAN },
  { photo: "manta", move: "ray", size: 0.62, x: 0.72, y: 0.33, speed: 0.06, beat: 5, far: 0.35, glow: CYAN },
  { photo: "kelp-c", move: "plant", size: 0.135, x: 0.345, y: 0, foot: 0, beat: 7, far: 0.45, glow: TEAL },
  { photo: "kelp-c", move: "plant", size: 0.15, x: 0.885, y: 0, foot: -0.02, beat: 8, far: 0.12, glow: TEAL, mirror: true },
  { photo: "kelp-c", move: "plant", size: 0.14, x: 0.615, y: 0, foot: -0.05, beat: 6.4, far: 0.3, glow: TEAL, mirror: true },
  { photo: "kelp-c", move: "plant", size: 0.16, x: 0.035, y: 0, foot: -0.1, beat: 7.5, glow: TEAL },
  { photo: "jelly-tendril", move: "jelly", size: 0.3, x: 0.27, y: 0.5, beat: 4.4, glow: CYAN, far: 0.1 },
  { photo: "jelly-moon", move: "jelly", size: 0.36, x: 0.48, y: 0.42, beat: 4.8, glow: CYAN, alpha: 0.92 },
  { photo: "seafan", move: "plant", size: 1.05, x: 0.19, y: 0, foot: 0.08, beat: 9, glow: VIOLET },
  { photo: "tang", move: "fish", size: 0.15, x: 0.1, y: 0.62, speed: 0.13, beat: 1.1, glow: GOLD },
  { photo: "tang", move: "fish", size: 0.12, x: 0.03, y: 0.68, speed: 0.13, beat: 1, glow: GOLD, far: 0.1 },
  { photo: "tang", move: "fish", size: 0.11, x: 0.06, y: 0.55, speed: 0.13, beat: 1.2, glow: GOLD, far: 0.15, wide: true },
  { photo: "anthias", move: "fish", size: 0.17, x: 0.58, y: 0.58, speed: -0.16, beat: 0.9, glow: GOLD },
  { photo: "anthias", move: "fish", size: 0.13, x: 0.63, y: 0.51, speed: -0.16, beat: 0.8, glow: GOLD, far: 0.15, wide: true },
  { photo: "surgeonfish", move: "fish", size: 0.24, x: 0.36, y: 0.6, speed: 0.1, beat: 1.4, glow: CYAN },
  { photo: "angelfish", move: "fish", size: 0.27, x: 0.8, y: 0.62, speed: -0.075, beat: 1.8, glow: CYAN, wide: true },
  { photo: "turtle-green", move: "ray", size: 0.44, x: 0.55, y: 0.4, speed: 0.055, beat: 4.2, glow: TEAL },
  { photo: "discus", move: "fish", size: 0.22, x: 0.9, y: 0.48, speed: 0.07, beat: 1.7, glow: CYAN, wide: true },
  { photo: "jelly-violet", move: "jelly", size: 0.42, x: 0.76, y: 0.36, beat: 4.2, glow: VIOLET },
  { photo: "lionfish", move: "fish", size: 0.34, x: 0.42, y: 0.72, speed: -0.04, beat: 2.6, glow: GOLD },
  { photo: "coral-blue", move: "still", size: 0.5, x: 0.71, y: 0, foot: 0.1, glow: CYAN },
  { photo: "coral-fire", move: "still", size: 0.42, x: 0.455, y: 0, foot: 0.07, glow: VIOLET },
  { photo: "seadragon", move: "ray", size: 0.27, x: 0.85, y: 0.7, speed: 0.02, beat: 3.4, glow: GOLD },
  { photo: "clownfish", move: "fish", size: 0.13, x: 0.55, y: 0.78, speed: 0.06, beat: 1, glow: GOLD },
  { photo: "anemonefish", move: "fish", size: 0.12, x: 0.7, y: 0.74, speed: -0.05, beat: 1.1, glow: GOLD },
  { photo: "cardinalfish", move: "fish", size: 0.16, x: 0.25, y: 0.74, speed: -0.045, beat: 1.5, glow: CYAN, wide: true },
  { photo: "coral-hammer", move: "plant", size: 0.44, x: 0.94, y: 0, foot: 0.08, beat: 5, glow: TEAL },
  { photo: "coral-hammer", move: "plant", size: 0.3, x: 0.33, y: 0, foot: 0.09, beat: 5.6, glow: TEAL, mirror: true },
];

const HERO: Creature[] = [
  { photo: "manta", move: "ray", size: 0.42, x: 0.3, y: 0.24, speed: 0.03, beat: 6, far: 0.72, glow: CYAN, wide: true },
  { photo: "jelly-moon", move: "jelly", size: 0.17, x: 0.53, y: 0.17, beat: 5, far: 0.5, glow: CYAN, alpha: 0.8, wide: true },
  { photo: "jelly-ribbon", move: "jelly", size: 0.24, x: 0.93, y: 0.74, beat: 5.4, far: 0.25, glow: CYAN, wide: true },
  { photo: "jelly-tendril", move: "jelly", size: 0.27, x: 0.945, y: 0.42, beat: 4.6, glow: CYAN },
  { photo: "jelly-violet", move: "jelly", size: 0.36, x: 0.665, y: 0.27, beat: 4.4, glow: VIOLET },
];

/** The opening of every other page. The words stand on the left, so the jellyfish keep to the right. */
const BANNER: Creature[] = [
  { photo: "whaleshark", move: "fish", size: 1.15, x: 0.62, y: 0.42, speed: 0.07, beat: 6, far: 0.6, glow: CYAN, wide: true },
  { photo: "manta", move: "ray", size: 0.72, x: 0.36, y: 0.36, speed: -0.085, beat: 5, far: 0.45, glow: CYAN, wide: true },
  { photo: "jelly-moon", move: "jelly", size: 0.36, x: 0.56, y: 0.5, beat: 4.8, far: 0.25, glow: CYAN, alpha: 0.92, wide: true },
  { photo: "jelly-tendril", move: "jelly", size: 0.34, x: 0.67, y: 0.55, beat: 4.4, far: 0.1, glow: CYAN, wide: true },
  { photo: "turtle-green", move: "ray", size: 0.56, x: 0.75, y: 0.66, speed: 0.08, beat: 4.2, far: 0.1, glow: TEAL },
  { photo: "jelly-violet", move: "jelly", size: 0.56, x: 0.8, y: 0.5, beat: 4.2, glow: VIOLET },
  { photo: "jelly-ribbon", move: "jelly", size: 0.42, x: 0.94, y: 0.56, beat: 5.4, glow: CYAN, wide: true },
  { photo: "tang", move: "fish", size: 0.16, x: 0.6, y: 0.74, speed: 0.17, beat: 1.1, glow: GOLD },
  { photo: "tang", move: "fish", size: 0.13, x: 0.576, y: 0.82, speed: 0.17, beat: 1, glow: GOLD, far: 0.1 },
  { photo: "tang", move: "fish", size: 0.12, x: 0.587, y: 0.66, speed: 0.17, beat: 1.2, glow: GOLD, far: 0.15 },
  { photo: "anthias", move: "fish", size: 0.17, x: 0.9, y: 0.8, speed: -0.2, beat: 0.9, glow: GOLD },
  { photo: "anthias", move: "fish", size: 0.13, x: 0.925, y: 0.72, speed: -0.2, beat: 0.8, glow: GOLD, far: 0.15 },
  { photo: "angelfish", move: "fish", size: 0.3, x: 0.98, y: 0.7, speed: -0.11, beat: 1.8, glow: CYAN, wide: true },
  { photo: "surgeonfish", move: "fish", size: 0.24, x: 0.45, y: 0.62, speed: 0.13, beat: 1.4, glow: CYAN, wide: true },
];

const VERTEX = `#version 300 es
in vec2 a;
uniform vec2 view, at, box;
uniform float t, face, pad;
uniform int move;
out vec2 uv;
out float shade;
void main() {
  vec2 p = (a - .5) * (1. + pad * 2.) + .5;
  uv = p;
  shade = 1.;
  float u = clamp(p.x, 0., 1.), v = clamp(p.y, 0., 1.);
  if (move == 0) {
    float tail = 1. - u;
    float swing = sin(t - tail * 1.6);
    p.x += .13 * tail * tail * (.5 + .5 * swing);
    p.y += .015 * tail * sin(t * .5 + tail * 3.);
    shade += .22 * tail * swing;
  } else if (move == 1) {
    float bell = 1. - smoothstep(.25, .6, v);
    float beat = sin(t) * .6 + sin(t * 2. + .6) * .22;
    p.x = .5 + (p.x - .5) * (1. - .13 * bell * beat);
    p.y = p.y * (1. + .07 * beat) - .03 * beat;
    p.x += .07 * v * v * sin(t * .55 - v * 4.5) + .02 * v * sin(t * .9 - v * 11.);
    shade += .16 * beat * bell;
  } else if (move == 2) {
    float up = 1. - v;
    p.x += (.05 * sin(t + up * 2.2) + .02 * sin(t * 1.7 + up * 6.)) * up * sqrt(up) * box.y / box.x * .8;
  } else if (move == 3) {
    float wing = sin(t - abs(u - .55) * 2.6);
    p.y = .5 + (p.y - .5) * (1. - .16 * (.5 + .5 * wing)) + .025 * wing;
    shade += .1 * wing;
  }
  vec2 q = (p - .5) * box * vec2(face, 1.) + at;
  gl_Position = vec4(q / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
in float shade;
uniform sampler2D photo;
uniform float far, alpha, lod, light;
uniform vec3 glow, water;
out vec4 color;
void main() {
  if (light > 0.) {
    vec2 e = smoothstep(vec2(-.24), vec2(.1), uv) * smoothstep(vec2(1.24), vec2(.9), uv);
    float a = textureLod(photo, uv, lod).a * .6 + textureLod(photo, uv, lod + 1.2).a * .5;
    color = vec4(glow * a * e.x * e.y * light, 0.);
    return;
  }
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) discard;
  vec4 c = texture(photo, uv);
  vec3 lit = c.rgb * shade * vec3(.86, .97, 1.08) + glow * c.a * .05;
  color = vec4(mix(lit, water * c.a, far), c.a) * alpha;
}`;

const WATER_VERTEX = `#version 300 es
in vec2 a;
out vec2 uv;
void main() { uv = a; gl_Position = vec4(a * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;

const WATER_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform float t, wide, hero;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec3 top = mix(vec3(.08, .47, .70), vec3(.07, .40, .62), hero);
  vec3 low = mix(vec3(.035, .26, .45), vec3(.04, .27, .47), hero);
  vec3 c = mix(top, low, smoothstep(0., 1., uv.y));
  float x = uv.x * wide;
  c += vec3(.02, .16, .24) * exp(-pow(length(vec2(x - wide * .7, (uv.y - .3) * 1.2)), 2.) * 1.3);
  c += vec3(.05, .06, .16) * exp(-pow(length(vec2(x - wide * .2, uv.y - .75)), 2.) * 2.2) * (1. - hero * .6);
  float s = x + uv.y * .55;
  float ray = sin(s * 5. + t * .11) * sin(s * 8.7 - t * .17) + .5 * sin(s * 17. + t * .23);
  c += vec3(.05, .26, .34) * smoothstep(.15, 1.4, ray) * (1. - smoothstep(.0, .85, uv.y)) * .55;
  for (int i = 0; i < 3; i++) {
    float f = float(i), k = 7. + f * 5.;
    vec2 g = vec2(x + .03 * sin(t * .3 + uv.y * 6. + f), uv.y + t * (.012 + f * .005)) * k;
    vec2 cell = floor(g), q = fract(g) - .5;
    float r = hash(cell + f * 17.);
    q += (vec2(hash(cell + 3.), hash(cell + 9.)) - .5) * .3;
    float d = length(q);
    float on = step(.74 + hero * .1, r) * (.55 + .45 * sin(t * (.6 + r) + r * 40.));
    c += mix(vec3(.2, .9, 1.), vec3(.7, .4, 1.), step(.9, r)) * on * mix(.6, .3, hero) * (smoothstep(.09, .0, d) * .8 + smoothstep(.33, .0, d) * .13);
  }
  c += (hash(gl_FragCoord.xy) - .5) / 200.;
  color = vec4(c, 1.);
}`;

export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const result = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(result, shader);
  }
  gl.bindAttribLocation(result, 0, "a");
  gl.linkProgram(result);
  const at = (name: string) => gl.getUniformLocation(result, name);
  return { result, at };
}

/** True while a camera tool on the page, or in a frame of it, is reading the camera. */
function cameraIsOn() {
  const pages: (Document | null)[] = [document];
  document.querySelectorAll("iframe").forEach((frame) => {
    try {
      pages.push(frame.contentDocument);
    } catch {
      // A frame from another site can't be read.
    }
  });
  return pages.some((page) =>
    Array.from(page?.querySelectorAll("video") ?? []).some((video) => (video.srcObject as MediaStream | null)?.active),
  );
}

/** Starts the scene and returns a function that stops it and frees the GPU. */
export function startSea(
  canvas: HTMLCanvasElement,
  kind: SeaKind,
  photoUrl: (name: string) => string,
): () => void {
  if (kind === "waves") return startWaves(canvas);
  if (kind === "globe") return startGlobe(canvas);
  if (kind === "network") return startNetwork(canvas);
  const scene = kind === "hero" || kind === "banner" ? kind : "footer";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  // Without WebGL 2 the plain sea colour behind the canvas stays.
  if (!gl) {
    canvas.hidden = true;
    return () => {};
  }

  const creatures = { hero: HERO, banner: BANNER, footer: FOOTER }[scene];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const photos = new Map<string, { texture: WebGLTexture; ratio: number; width: number }>();
  let stopped = false;
  let visible = false;
  let frame = 0;
  let clock = 20;
  let last = 0;
  let checked = 0;
  let resting = false;

  const water = program(gl, WATER_VERTEX, WATER_FRAGMENT);
  const animal = program(gl, VERTEX, FRAGMENT);
  const waterAt = { t: water.at("t"), wide: water.at("wide"), hero: water.at("hero") };
  const names = ["view", "at", "box", "t", "face", "pad", "move", "far", "alpha", "lod", "light", "glow", "water"] as const;
  const set = Object.fromEntries(names.map((name) => [name, animal.at(name)])) as Record<
    (typeof names)[number],
    WebGLUniformLocation | null
  >;

  // One 24 by 24 grid is shared by every drawing.
  const N = 24;
  const points: number[] = [];
  const order: number[] = [];
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) points.push(x / N, y / N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * (N + 1) + x;
      order.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1);
    }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const load = (name: string) => {
    const image = new Image();
    image.onload = () => {
      if (stopped) return;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      photos.set(name, { texture, ratio: image.naturalHeight / image.naturalWidth, width: image.naturalWidth });
      if (still) draw();
    };
    image.src = photoUrl(name);
  };

  function draw() {
    const scale = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (!width || !height || !gl) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const wide = width / height;
    const narrow = wide < (kind === "banner" ? 2.6 : 1.5);

    gl.disable(gl.BLEND);
    gl.useProgram(water.result);
    gl.uniform1f(waterAt.t, clock);
    gl.uniform1f(waterAt.wide, wide);
    gl.uniform1f(waterAt.hero, { hero: 1, banner: 0.5, footer: 0 }[scene]);
    gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);

    gl.enable(gl.BLEND);
    gl.useProgram(animal.result);
    gl.uniform2f(set.view, wide, 1);
    gl.uniform3f(set.water, 0.06, 0.38, 0.6);

    creatures.forEach((creature, index) => {
      const photo = photos.get(creature.photo);
      if (!photo || (narrow && creature.wide)) return;
      // Kelp keeps its height on phones, so that it still reaches the surface.
      const shrink = kind === "hero" ? 0.5 : creature.photo === "kelp-c" ? 1 : 0.8;
      const size = creature.size * (narrow ? shrink : 1);
      const tall = size * photo.ratio;
      const speed = creature.speed ?? 0;
      let x = creature.x * wide;
      // On phones the hero text fills the middle, so its jellyfish stay by the portrait.
      let y = narrow && kind === "hero" ? creature.y * 0.7 : creature.y;
      if (speed) {
        // Swim across, leave the scene, and come back in from the other side.
        const loop = Math.max(wide, 2.4) + size * 1.4;
        x = ((((creature.x * loop + clock * speed) % loop) + loop) % loop) - size * 0.7;
        y += 0.025 * Math.sin(clock * 0.45 + index * 2);
      } else if (creature.move === "jelly") {
        x += 0.05 * Math.sin(clock * 0.13 + index * 1.7);
        y += 0.045 * Math.sin(clock * 0.21 + index * 2.3);
      }
      if (creature.foot !== undefined) y = 1 - creature.foot - tall / 2;

      gl.bindTexture(gl.TEXTURE_2D, photo.texture);
      gl.uniform2f(set.at, x, y);
      gl.uniform2f(set.box, size, tall);
      gl.uniform1f(set.t, (clock * Math.PI * 2) / (creature.beat ?? 6) + index * 1.3);
      gl.uniform1f(set.face, speed < 0 || creature.mirror ? -1 : 1);
      gl.uniform1i(set.move, { fish: 0, jelly: 1, plant: 2, ray: 3, still: 4 }[creature.move]);
      gl.uniform1f(set.far, creature.far ?? 0);
      gl.uniform1f(set.alpha, creature.alpha ?? 1);
      gl.uniform3fv(set.glow, creature.glow ?? CYAN);
      gl.uniform1f(set.lod, Math.max(2, Math.log2(photo.width / 14)));

      const strength = { jelly: 0.42, plant: 0.3, still: 0.26, fish: 0.2, ray: 0.18 }[creature.move];
      gl.uniform1f(set.pad, 0.25);
      gl.uniform1f(set.light, strength * (1 - (creature.far ?? 0) * 0.7) * (0.85 + 0.15 * Math.sin(clock * 0.8 + index)));
      gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(set.pad, 0);
      gl.uniform1f(set.light, 0);
      gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
    });
    canvas.dataset.ready = "true";
  }

  const tick = (now: number) => {
    frame = 0;
    if (stopped || !visible) return;
    // The heading rests while a camera tool runs, so that the tool keeps the whole computer.
    if (scene === "banner" && now - checked > 700) {
      checked = now;
      resting = cameraIsOn();
    }
    if (resting) {
      last = now;
      frame = requestAnimationFrame(tick);
      return;
    }
    clock += Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  };

  let loaded = false;
  // Photos load, and the sea moves, only when the scene is near the screen.
  const watch = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !loaded) {
        loaded = true;
        new Set(creatures.map((creature) => creature.photo)).forEach(load);
      }
      if (!visible) return;
      if (still) draw();
      else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    { rootMargin: "300px" },
  );
  watch.observe(canvas);
  const resize = new ResizeObserver(() => {
    if (still) draw();
  });
  resize.observe(canvas);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    watch.disconnect();
    resize.disconnect();
    photos.forEach(({ texture }) => gl.deleteTexture(texture));
    gl.deleteProgram(water.result);
    gl.deleteProgram(animal.result);
  };
}
