/**
 * Journey to the galaxy: the opening of every page. Behind it lie the photographed Milky Way,
 * the Andromeda galaxy and the Orion nebula; in front of them four constellations, our solar
 * system, large planets that pass by, asteroids and burning meteors.
 *
 * Lengths are in scene heights, so 1 is the height of the picture. Sizes and distances are
 * chosen for the eye; the real ones would leave every planet smaller than a pixel.
 */
import { cameraIsOn, program } from "./gl";

export type SpaceKind = "hero" | "banner";

const PICTURES = [
  "milky-way", "andromeda", "orion-nebula",
  "mercury", "venus", "earth", "moon", "mars", "jupiter", "saturn", "uranus", "neptune",
] as const;
type Picture = (typeof PICTURES)[number];

type Planet = {
  picture: Picture;
  /** Half width of the orbit, width of the planet, seconds for one round, place at the start (0 to 1). */
  orbit: number;
  size: number;
  year: number;
  start: number;
  /** Seconds for one turn, and lean of the axis in radians. */
  day: number;
  lean: number;
  air: [number, number, number];
};

const NO_AIR: [number, number, number] = [0, 0, 0];
const PLANETS: Planet[] = [
  { picture: "mercury", orbit: 0.3, size: 0.05, year: 11, start: 0.1, day: 20, lean: 0, air: NO_AIR },
  { picture: "venus", orbit: 0.44, size: 0.085, year: 18, start: 0.62, day: 40, lean: 0.05, air: [0.5, 0.36, 0.14] },
  { picture: "earth", orbit: 0.63, size: 0.11, year: 26, start: 0.28, day: 12, lean: 0.41, air: [0.2, 0.5, 1] },
  { picture: "mars", orbit: 0.82, size: 0.075, year: 36, start: 0.86, day: 12, lean: 0.44, air: [0.5, 0.2, 0.08] },
  { picture: "jupiter", orbit: 1.24, size: 0.25, year: 62, start: 0.4, day: 9, lean: 0.05, air: [0.3, 0.22, 0.14] },
  { picture: "saturn", orbit: 1.62, size: 0.19, year: 84, start: 0.08, day: 10, lean: 0.46, air: [0.3, 0.24, 0.12] },
  { picture: "uranus", orbit: 1.95, size: 0.12, year: 108, start: 0.55, day: 14, lean: 1.5, air: [0.1, 0.4, 0.45] },
  { picture: "neptune", orbit: 2.25, size: 0.12, year: 132, start: 0.7, day: 14, lean: 0.49, air: [0.08, 0.25, 0.7] },
];
/** Between Mars and Jupiter. */
const BELT = 1.02;

/** The large planets that the journey passes, in this order. */
const PASSING: { picture: Picture; size: number; y: number; day: number; lean: number; air: [number, number, number] }[] = [
  { picture: "earth", size: 0.56, y: 0.64, day: 60, lean: 0.41, air: [0.2, 0.52, 1] },
  { picture: "saturn", size: 0.42, y: 0.6, day: 30, lean: 0.42, air: [0.34, 0.27, 0.13] },
  { picture: "mars", size: 0.36, y: 0.5, day: 50, lean: 0.44, air: [0.55, 0.22, 0.08] },
  { picture: "jupiter", size: 0.66, y: 0.66, day: 34, lean: 0.05, air: [0.32, 0.24, 0.15] },
  { picture: "neptune", size: 0.34, y: 0.52, day: 40, lean: 0.49, air: [0.1, 0.32, 0.9] },
];

/** Bright stars from the Yale Bright Star Catalogue: right ascension in hours, declination in degrees, brightness. */
type Constellation = { stars: [number, number, number][]; lines: [number, number][] };
const URSA_MAJOR: Constellation = {
  stars: [[11.062, 61.75, 1.8], [11.031, 56.38, 2.4], [11.897, 53.69, 2.4], [12.257, 57.03, 3.3], [12.9, 55.96, 1.8], [13.399, 54.92, 2.2], [13.792, 49.31, 1.9]],
  lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
};
const ORION: Constellation = {
  stars: [[5.92, 7.41, 0.5], [5.242, -8.2, 0.1], [5.419, 6.35, 1.6], [5.533, -0.3, 2.2], [5.604, -1.2, 1.7], [5.679, -1.94, 1.8], [5.796, -9.67, 2.1], [5.586, 9.93, 3.4]],
  lines: [[0, 5], [5, 6], [6, 1], [1, 3], [3, 2], [2, 7], [7, 0], [3, 4], [4, 5]],
};
const CASSIOPEIA: Constellation = {
  stars: [[0.153, 59.15, 2.3], [0.675, 56.54, 2.2], [0.945, 60.72, 2.5], [1.43, 60.24, 2.7], [1.907, 63.67, 3.4]],
  lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
};
const SCORPIUS: Constellation = {
  stars: [
    [16.09, -19.81, 2.6], [16.006, -22.62, 2.3], [15.981, -26.11, 2.9], [16.353, -25.59, 2.9], [16.49, -26.43, 1], [16.598, -28.22, 2.8], [16.836, -34.29, 2.3],
    [16.865, -38.05, 3], [16.91, -42.36, 3.6], [17.203, -43.24, 3.3], [17.622, -43, 1.9], [17.793, -40.13, 3], [17.708, -39.03, 2.4], [17.56, -37.1, 1.6],
  ],
  lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]],
};

type Layout = {
  /** The Sun, across (share of the width) and down, and the scale of the whole solar system. */
  sun: [number, number];
  scale: number;
  /** Height of an orbit against its width, and its lean. */
  flat: number;
  lean: number;
  andromeda: [number, number, number];
  nebula: [number, number, number];
  constellations: { of: Constellation; at: [number, number]; size: number }[];
  /** The Milky Way: height of its middle at the left edge, its slope, and the size of the picture. */
  way: [number, number, number];
  passing: { scale: number; gap: number; speed: number } | null;
  rocks: number;
  /** Words stand to the left of this share of the width; what passes there grows faint. */
  words: number;
  faint: number;
};

/** The site header covers the top of the picture: about a quarter of a banner and a tenth of Home. */
function layoutFor(kind: SpaceKind, wide: number): Layout {
  if (kind === "banner") {
    if (wide < 2.6)
      return {
        sun: [0.8, 0.46], scale: 0.44, flat: 0.3, lean: -0.22, andromeda: [0.86, 0.84, 0.5], nebula: [0.1, 0.3, 0.4],
        constellations: [{ of: CASSIOPEIA, at: [0.42, 0.36], size: 0.2 }],
        way: [0.95, -0.42, 1.5], passing: { scale: 0.42, gap: 2.2, speed: 0.05 }, rocks: 7, words: 0.7, faint: 0.55,
      };
    return {
      sun: [0.735, 0.6], scale: Math.min(1, wide / 8.2), flat: 0.2, lean: -0.1, andromeda: [0.935, 0.58, 0.8], nebula: [0.05, 0.6, 0.7],
      constellations: [
        { of: URSA_MAJOR, at: [0.545, 0.5], size: 0.55 },
        { of: ORION, at: [0.86, 0.64], size: 0.56 },
        { of: SCORPIUS, at: [0.12, 0.62], size: 0.6 },
      ],
      way: [0.98, -0.07, 2.1], passing: { scale: 1, gap: 4.4, speed: 0.1 }, rocks: 14, words: wide < 6 ? 0.58 : 0.5, faint: 0.35,
    };
  }
  if (wide < 1.5)
    return {
      sun: [0.85, 0.135], scale: 0.17 + wide * 0.05, flat: 0.34, lean: -0.4, andromeda: [0.17, 0.155, 0.2], nebula: [0.9, 0.66, 0.2],
      constellations: [
        { of: URSA_MAJOR, at: [0.24, 0.36], size: 0.13 },
        { of: ORION, at: [0.86, 0.4], size: 0.13 },
      ],
      way: [0.5, -0.5, 0.75], passing: { scale: 0.26, gap: 0.8, speed: 0.016 }, rocks: 8, words: 0.5, faint: 0.6,
    };
  return {
    sun: [0.9, 0.67], scale: 0.4, flat: 0.32, lean: -0.3, andromeda: [0.905, 0.27, 0.44], nebula: [0.06, 0.24, 0.42],
    constellations: [
      { of: URSA_MAJOR, at: [0.4, 0.185], size: 0.16 },
      { of: ORION, at: [0.105, 0.68], size: 0.27 },
      { of: CASSIOPEIA, at: [0.62, 0.86], size: 0.12 },
    ],
    way: [0.98, -0.3, 1.15], passing: { scale: 0.36, gap: 1.35, speed: 0.032 }, rocks: 14, words: 0.56, faint: 0.3,
  };
}

const QUAD = `#version 300 es
in vec2 a;
uniform vec2 view, at, half_;
uniform float turn;
out vec2 p;
void main() {
  p = a * 2. - 1.;
  vec2 q = p * half_;
  float c = cos(turn), s = sin(turn);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + at;
  gl_Position = vec4(q / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const NOISE = `
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float cloud(vec3 p) { return noise(p) * .5 + noise(p * 2.1) * .27 + noise(p * 4.3) * .15 + noise(p * 8.7) * .08; }`;

/** Deep sky: the Milky Way and stars, the nearest of which drift past as the journey goes on. */
const SKY = `#version 300 es
precision highp float;
in vec2 p;
uniform sampler2D photo;
uniform float t, wide, ready, pixel;
uniform vec3 way;
out vec4 color;
${NOISE}
vec3 stars(vec2 q, float cells, float keep, float size) {
  vec2 g = q * cells, cell = floor(g);
  float r = hash(vec3(cell, cells));
  if (r < keep) return vec3(0.);
  float r2 = hash(vec3(cell, cells + 7.)), r3 = hash(vec3(cell, cells + 13.));
  vec2 d = (fract(g) - .5 - (vec2(r2, r3) - .5) * .6) / cells;
  float s = max(size * (.35 + r2 * r2), pixel * .75);
  float l = length(d);
  float twinkle = .62 + .38 * sin(t * (.7 + r3 * 2.2) + r2 * 40.);
  float glint = smoothstep(.92, 1., r2) * exp(-l / (s * 3.)) * exp(-min(abs(d.x), abs(d.y)) / (pixel * .6)) * .8;
  vec3 tint = mix(vec3(1., .78, .56), vec3(.62, .8, 1.), smoothstep(.15, .8, r3));
  return tint * (exp(-l * l / (s * s)) + exp(-l / (s * 2.6)) * .16 + glint) * twinkle * (.35 + .85 * r2);
}
void main() {
  vec2 q = vec2((p.x * .5 + .5) * wide, p.y * .5 + .5);
  vec3 c = mix(vec3(.012, .02, .07), vec3(.03, .02, .085), q.y);
  float haze = noise(vec3(q * 1.6, t * .01)) * .65 + noise(vec3(q * 3.7, t * .013)) * .35;
  c += vec3(.03, .02, .1) * haze + vec3(.0, .035, .08) * smoothstep(.55, .95, haze);
  float slope = way.y, k = 1. / sqrt(1. + slope * slope);
  vec2 along = vec2(k, slope * k);
  vec2 m = q - vec2(0., way.x);
  vec2 strip = vec2(dot(m, along) - wide * .72, dot(m, vec2(-along.y, along.x))) / way.z;
  vec3 g = texture(photo, vec2(.5 + strip.x * .25 + .022 * sin(t * .02), .5 + strip.y)).rgb;
  c += g * g * vec3(1.5, 1.35, 1.6) * ready * smoothstep(.5, .3, abs(strip.y)) + g * vec3(.28, .22, .4) * ready * smoothstep(.5, .3, abs(strip.y));
  float dust = .35 + 1.4 * dot(g, vec3(.33)) * ready;
  c += stars(q + vec2(t * .0006, 0.), 46., .72, .0016) * dust;
  c += stars(q + vec2(t * .002, 0.), 19., .72, .0026) * .8;
  c += stars(q + vec2(t * .007, t * .0004), 8., .74, .0042);
  c += (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 160.;
  color = vec4(c, 1.);
}`;

const PHOTO = `#version 300 es
precision highp float;
in vec2 p;
uniform sampler2D photo;
uniform float alpha;
out vec4 color;
void main() {
  vec3 c = texture(photo, p * .5 + .5).rgb;
  color = vec4(c * alpha * smoothstep(1., .75, length(p)), 0.);
}`;

const SUN = `#version 300 es
precision highp float;
in vec2 p;
uniform float t, alpha;
out vec4 color;
${NOISE}
void main() {
  // The disc fills a quarter of the drawing; the rest is its light.
  vec2 q = p * 4.;
  float r = length(q);
  vec3 c = vec3(0.);
  if (r < 1.02) {
    vec3 n = vec3(q, sqrt(max(0., 1. - r * r)));
    float boil = cloud(n * 3.2 + vec3(t * .06, t * .03, t * .05));
    float fine = cloud(n * 9. - vec3(0., t * .08, 0.));
    c = mix(vec3(1., .34, .04), vec3(1., .86, .42), smoothstep(.3, .75, boil * .65 + fine * .4)) * (.75 + .55 * n.z) * smoothstep(1.02, .97, r) * 1.25;
  }
  float angle = atan(q.y, q.x);
  float flame = cloud(vec3(cos(angle) * 2.2, sin(angle) * 2.2, r * .8 - t * .16));
  float out_ = max(0., r - .96);
  c += vec3(1., .5, .13) * exp(-out_ * (5.2 - flame * 4.2)) * step(.9, r) * (.55 + flame * .9);
  c += vec3(1., .42, .14) * .3 * exp(-out_ * 1.35);
  c *= smoothstep(1., .6, length(p));
  color = vec4(c * alpha, clamp(smoothstep(1.02, .97, r), 0., 1.) * alpha);
}`;

const PLANET = `#version 300 es
precision highp float;
in vec2 p;
uniform sampler2D photo;
uniform float turn_, lean, lod, alpha, pixel, rings, pad;
uniform vec3 light, air;
out vec4 color;
${NOISE}
void main() {
  vec2 q = p * pad;
  float c = cos(lean), s = sin(lean);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  vec3 l = normalize(vec3(c * light.x + s * light.y, -s * light.x + c * light.y, light.z));
  float r = length(q);
  vec4 body = vec4(0.);
  float front = -9.;
  if (r < 1.) {
    vec3 n = vec3(q, sqrt(1. - r * r));
    front = n.z;
    // The north pole leans a little towards the eye.
    float tip = .3;
    vec3 m = vec3(n.x, n.y * cos(tip) + n.z * sin(tip), -n.y * sin(tip) + n.z * cos(tip));
    vec2 uv = vec2(atan(m.x, m.z) / 6.2831853 + turn_, .5 + asin(clamp(m.y, -1., 1.)) / 3.1415927);
    vec3 skin = textureLod(photo, uv, lod).rgb;
    skin = pow(skin, vec3(1.25));
    float sunny = dot(n, l), day = smoothstep(-.12, .75, sunny);
    float rim = pow(1. - n.z, 2.6);
    vec3 lit = skin * (day * 1.55 + .035) + air * rim * (.15 + 1.1 * smoothstep(-.3, .5, sunny));
    body = vec4(lit, 1.) * smoothstep(1., 1. - pixel * 1.6, r);
  }
  float halo = exp(-max(0., r - 1.) * 9.) * step(1., r + pixel) * smoothstep(-.5, .6, dot(normalize(vec3(q, .15)), l));
  vec4 result = body + vec4(air * halo * .5, 0.) * (1. - body.a);
  if (rings > 0.) {
    float open = .38;
    vec3 w = vec3(q, q.y * cos(open) / sin(open));
    float d = length(w);
    float inside = smoothstep(1.24, 1.3, d) * smoothstep(2.3, 2.24, d) * (1. - .92 * smoothstep(1.9, 1.94, d) * smoothstep(2.04, 2., d));
    float grain = .55 + .45 * noise(vec3(d * 26., 1., 1.)) - .3 * smoothstep(1.55, 1.3, d);
    float shade = dot(w, l) < 0. && length(w - l * dot(w, l)) < 1. ? .12 : 1.;
    vec4 band = vec4(vec3(.93, .8, .6) * grain * shade * 1.1, 1.) * inside * (.45 + .5 * grain);
    result = (w.z > 0. || r >= 1.) ? band + result * (1. - band.a) : result;
  }
  // Faint planets are dark, not see-through.
  color = vec4(result.rgb * alpha, result.a);
}`;

/** A rock: a ball with a rough, cratered surface, found by walking along the line of sight. */
const ROCK = `#version 300 es
precision highp float;
in vec2 p;
uniform float t, seed, alpha, pixel;
uniform vec3 light;
out vec4 color;
${NOISE}
mat3 spin(float a, float b) {
  float c = cos(a), s = sin(a), d = cos(b), e = sin(b);
  return mat3(c, 0., s, 0., 1., 0., -s, 0., c) * mat3(1., 0., 0., 0., d, -e, 0., e, d);
}
float shape(vec3 q) {
  q *= vec3(1., 1.28, 1.12);
  return length(q) - .62 - .42 * (noise(q * 1.7 + seed) - .5) - .12 * (noise(q * 4.6 + seed) - .5);
}
void main() {
  mat3 m = spin(t, t * .63 + seed);
  vec3 o = m * vec3(p, 1.1), d = m * vec3(0., 0., -1.);
  float z = 0., h = 1.;
  for (int i = 0; i < 16; i++) { h = shape(o + d * z) * .7; z += h; if (h < .006 || z > 2.2) break; }
  if (h > .03) discard;
  vec3 q = o + d * z;
  vec2 e = vec2(.03, 0.);
  vec3 n = normalize(vec3(shape(q + e.xyy) - shape(q - e.xyy), shape(q + e.yxy) - shape(q - e.yxy), shape(q + e.yyx) - shape(q - e.yyx))
    + .11 * (vec3(noise(q * 13.), noise(q * 13. + 5.), noise(q * 13. + 9.)) - .5));
  float day = max(0., dot(n, m * normalize(light)));
  vec3 stone = mix(vec3(.3, .25, .22), vec3(.66, .57, .49), noise(q * 6. + seed));
  color = vec4((stone * (day * 1.6 + .05) + vec3(.03, .05, .1)) * alpha, 1.) * smoothstep(.03, .008, h);
}`;

/** A burning meteor. The drawing is a long strip; the head is at its right end. */
const METEOR = `#version 300 es
precision highp float;
in vec2 p;
uniform float t, alpha, ratio, seed;
out vec4 color;
${NOISE}
void main() {
  vec2 q = vec2((1. - p.x) * .5 * ratio, p.y) - vec2(1., 0.);
  float back = max(0., q.x), far = back / (ratio - 1.);
  float wild = noise(vec3(back * 1.6 - t * 9., q.y * 3., seed)) - .5;
  float y = q.y + wild * .5 * smoothstep(0., 3., back);
  float body = exp(-y * y * mix(26., 9., far)) * pow(1. - far, 2.2) * step(0., q.x);
  float head = exp(-dot(q, q) * 34.), glow = exp(-length(q) * 4.2);
  float spark = step(.9, noise(vec3(back * 5. - t * 14., q.y * 9., seed + 3.))) * body * .8;
  vec3 c = vec3(1., .95, .82) * head * 2.2 + vec3(1., .55, .2) * glow * 1.1;
  c += mix(vec3(1., .72, .34), vec3(.42, .5, 1.), smoothstep(.05, .7, far)) * (body * (1.1 + wild) + spark);
  color = vec4(c * alpha * smoothstep(1., .7, abs(p.y)), 0.);
}`;

const LINE_VERTEX = `#version 300 es
in vec2 a;
in vec4 b;
uniform vec2 view;
uniform float dot_;
out vec4 tint;
void main() { tint = b; gl_PointSize = dot_ * b.a; gl_Position = vec4(a / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;

const LINE_FRAGMENT = `#version 300 es
precision mediump float;
in vec4 tint;
uniform float round_;
out vec4 color;
void main() {
  if (round_ > 0.) {
    vec2 d = gl_PointCoord * 2. - 1.;
    float r = length(d);
    float star = exp(-r * r * 60.) * 1.4 + exp(-r * 7.) * .5 + exp(-min(abs(d.x), abs(d.y)) * 60.) * exp(-r * 5.) * .7;
    color = vec4(tint.rgb * star * smoothstep(1., .6, r) * round_, 0.);
  } else color = vec4(tint.rgb * tint.a, 0.);
}`;

const TAU = Math.PI * 2;
/** The same "random" number for the same input, so that the journey looks alike on every visit. */
const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const wrap = (x: number, size: number) => ((x % size) + size) % size;

/** Places a constellation in a box one unit tall or wide; east is on the left, as in the sky. */
function flatten({ stars }: Constellation) {
  const ra = stars.reduce((sum, star) => sum + star[0], 0) / stars.length;
  const points = stars.map(([a, d]) => [-(a - ra) * 15 * Math.cos((d * Math.PI) / 180), -d]);
  const xs = points.map((q) => q[0]);
  const ys = points.map((q) => q[1]);
  const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  return points.map(([x, y]) => [(x - middle[0]) / size, (y - middle[1]) / size]);
}

/** Starts the journey and returns a function that stops it and frees the GPU. */
export function startSpace(canvas: HTMLCanvasElement, kind: SpaceKind, pictureUrl: (name: string) => string): () => void {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  // Without WebGL 2 the still picture of the Milky Way behind the canvas stays.
  if (!context) {
    canvas.hidden = true;
    return () => {};
  }
  const gl = context;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pictures = new Map<Picture, WebGLTexture>();
  let stopped = false;
  let visible = false;
  let loaded = false;
  let resting = false;
  let frame = 0;
  let clock = 14;
  let last = 0;
  let checked = 0;
  let quality = 1;
  let slow = 0;

  const programs = {
    sky: program(gl, QUAD, SKY),
    photo: program(gl, QUAD, PHOTO),
    sun: program(gl, QUAD, SUN),
    planet: program(gl, QUAD, PLANET),
    rock: program(gl, QUAD, ROCK),
    meteor: program(gl, QUAD, METEOR),
    line: program(gl, LINE_VERTEX, LINE_FRAGMENT),
  };
  type Name = keyof typeof programs;
  const places = new Map<string, WebGLUniformLocation | null>();
  let current: Name = "sky";
  const use = (name: Name) => {
    current = name;
    gl.useProgram(programs[name].result);
  };
  const set = (name: string, ...v: number[]) => {
    const key = `${current}.${name}`;
    if (!places.has(key)) places.set(key, programs[current].at(name));
    const at = places.get(key)!;
    if (v.length === 1) gl.uniform1f(at, v[0]);
    else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
    else gl.uniform3f(at, v[0], v[1], v[2]);
  };

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const strokes = gl.createBuffer();
  const lineTint = gl.getAttribLocation(programs.line.result, "b");
  gl.enableVertexAttribArray(0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const load = (name: Picture) => {
    const image = new Image();
    image.onload = () => {
      if (stopped) return;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      pictures.set(name, texture);
      if (still) draw();
    };
    image.src = pictureUrl(name);
  };

  /** Draws one square, or strip, around a point. */
  const quad = (x: number, y: number, halfWidth: number, halfHeight = halfWidth, turn = 0) => {
    set("at", x, y);
    set("half_", halfWidth, halfHeight);
    set("turn", turn);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const flat = new Map<Constellation, number[][]>();

  function draw() {
    // At most two million dots, and fewer where the computer can't keep up.
    const most = Math.sqrt(2e6 / Math.max(1, canvas.clientWidth * canvas.clientHeight));
    const scale = Math.min(window.devicePixelRatio || 1, 1.6, most) * quality;
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const wide = width / height;
    const look = layoutFor(kind, wide);
    /** What stands behind the words is drawn faintly, so that they stay easy to read. */
    const clear = (x: number, reach = 0, words = look.words) => {
      const s = Math.min(1, Math.max(0, ((x - reach) / wide - words) / 0.08 + 0.5));
      return look.faint + (1 - look.faint) * s * s * (3 - 2 * s);
    };
    const start = (name: Name) => {
      use(name);
      set("view", wide, 1);
    };
    const show = (name: Picture) => {
      const texture = pictures.get(name);
      if (texture) gl.bindTexture(gl.TEXTURE_2D, texture);
      return Boolean(texture);
    };

    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(lineTint);
    gl.disable(gl.BLEND);
    start("sky");
    set("t", clock);
    set("wide", wide);
    set("pixel", 1 / height);
    set("ready", show("milky-way") ? 1 : 0);
    set("way", ...look.way);
    quad(wide / 2, 0.5, wide / 2, 0.5);
    gl.enable(gl.BLEND);

    // Far away: the nebula and Andromeda, which turns very slowly and comes a little closer.
    start("photo");
    const breath = 1 + 0.05 * Math.sin(clock * 0.07);
    if (show("orion-nebula")) {
      const [x, y, size] = look.nebula;
      set("alpha", 0.75 * clear(x * wide));
      quad(x * wide, y, (size / 2) * breath);
    }
    if (show("andromeda")) {
      const [x, y, size] = look.andromeda;
      set("alpha", 1.05);
      quad(x * wide, y, (size / 2) * breath, undefined, -0.5 + 0.06 * Math.sin(clock * 0.045));
    }

    // Lines and dots: constellations, orbits and the asteroid belt.
    const lines: number[] = [];
    const dots: number[] = [];
    look.constellations.forEach(({ of, at, size }, index) => {
      if (!flat.has(of)) flat.set(of, flatten(of));
      const drift = 0.012 * Math.sin(clock * 0.1 + index * 2);
      const points = flat.get(of)!.map(([x, y]) => [at[0] * wide + x * size + drift, at[1] + y * size]);
      const bright = clear(at[0] * wide + size / 3);
      const glow = bright * (0.34 + 0.16 * Math.sin(clock * 0.5 + index * 2.1));
      of.lines.forEach(([from, to]) => {
        lines.push(...points[from], 0.5, 0.75, 1, glow, ...points[to], 0.5, 0.75, 1, glow);
      });
      points.forEach((point, i) => {
        const beat = (0.8 + 0.2 * Math.sin(clock * 1.6 + i * 1.9)) * bright;
        const big = 1.25 - of.stars[i][2] * 0.17;
        const red = (of === ORION && i === 0) || (of === SCORPIUS && i === 4);
        dots.push(...point, beat, beat * (red ? 0.62 : 0.93), beat * (red ? 0.4 : 1.05), big);
      });
    });

    const sun = [look.sun[0] * wide, look.sun[1]];
    const cos = Math.cos(look.lean);
    const sin = Math.sin(look.lean);
    /** A point of an orbit: place on the picture and nearness, -1 behind the Sun to 1 in front of it. */
    const onOrbit = (radius: number, angle: number) => {
      const x = Math.cos(angle) * radius * look.scale;
      const y = Math.sin(angle) * radius * look.flat * look.scale;
      return [sun[0] + cos * x - sin * y, sun[1] + sin * x + cos * y, Math.sin(angle)];
    };
    /** On Home the four numbers reach farther to the right than the other words. */
    const clearAt = (x: number, y: number, reach = 0) => clear(x, reach, kind === "hero" && wide > 1.5 && y > 0.72 ? 0.8 : look.words);
    PLANETS.forEach(({ orbit }) => {
      for (let i = 0; i < 96; i++) {
        const [x1, y1, near] = onOrbit(orbit, (i / 96) * TAU);
        const [x2, y2] = onOrbit(orbit, ((i + 1) / 96) * TAU);
        const shine = (0.2 + 0.1 * near) * clear(x1);
        lines.push(x1, y1, 0.55, 0.72, 1, shine, x2, y2, 0.55, 0.72, 1, shine);
      }
    });
    for (let i = 0; i < 150; i++) {
      const radius = BELT + (chance(i) - 0.5) * 0.17;
      const [x, y] = onOrbit(radius, chance(i + 200) * TAU + clock * (TAU / 48));
      const shine = (0.35 + chance(i + 400) * 0.45) * clear(x);
      dots.push(x, y + (chance(i + 600) - 0.5) * 0.02, shine, shine * 0.85, shine * 0.68, 0.2 + chance(i + 800) * 0.14);
    }

    start("line");
    gl.bindBuffer(gl.ARRAY_BUFFER, strokes);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...lines, ...dots]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(lineTint);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(lineTint, 4, gl.FLOAT, false, 24, 8);
    set("round_", 0);
    gl.drawArrays(gl.LINES, 0, lines.length / 6);
    set("round_", 1);
    set("dot_", 26 * scale);
    gl.drawArrays(gl.POINTS, lines.length / 6, dots.length / 6);
    gl.disableVertexAttribArray(lineTint);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const planet = (
      { picture, day, lean, air }: Pick<Planet, "picture" | "day" | "lean" | "air">,
      x: number, y: number, size: number, light: number[], alpha: number,
    ) => {
      if (!show(picture) || x < -size * 2 || x > wide + size * 2) return;
      const ringed = picture === "saturn";
      const pad = ringed ? 2.4 : 1.5;
      set("pad", pad);
      set("rings", ringed ? 1 : 0);
      set("turn_", clock / day);
      set("lean", lean);
      set("air", ...air);
      set("light", ...light);
      set("alpha", alpha);
      set("pixel", 2 / (size * height));
      set("lod", Math.max(0, Math.log2((picture === "earth" ? 1024 : 512) / (Math.PI * size * height))));
      quad(x, y, (size / 2) * pad);
    };

    // The solar system, from the farthest planet to the nearest one, with the Sun between them.
    const around = PLANETS.map((body) => {
      const [x, y, near] = onOrbit(body.orbit, (body.start + clock / body.year) * TAU);
      return { body, x, y, near };
    }).sort((one, other) => one.near - other.near);
    let sunDone = false;
    const drawSun = () => {
      sunDone = true;
      start("sun");
      set("t", clock);
      set("alpha", 1);
      quad(sun[0], sun[1], 0.105 * look.scale * 4);
    };
    around.forEach(({ body, x, y, near }) => {
      if (!sunDone && near > 0) drawSun();
      start("planet");
      const size = body.size * look.scale * (1 + 0.28 * near);
      const light = [sun[0] - x, sun[1] - y, 0.35 * look.scale - near * 0.3 * look.scale];
      planet(body, x, y, size, light, clearAt(x, y));
      if (body.picture === "earth") {
        const month = clock * 1.1;
        const side = [x + Math.cos(month) * size * 0.95, y + Math.sin(month) * size * 0.34];
        planet({ picture: "moon", day: 30, lean: 0, air: NO_AIR }, side[0], side[1], size * 0.27, light, clear(x));
      }
    });
    if (!sunDone) drawSun();

    // Large planets that the journey passes.
    if (look.passing) {
      const { scale: much, gap, speed } = look.passing;
      const loop = Math.max(gap * PASSING.length, wide + 1.6 * much);
      start("planet");
      PASSING.forEach((body, i) => {
        const x = wrap(wide * 0.97 + (i * loop) / PASSING.length - clock * speed, loop) - 0.8 * much;
        const size = body.size * much;
        const y = kind === "hero" ? (body.y > 0.55 ? 0.86 : 0.17) : body.y;
        const bright = clearAt(x, y, size * 0.3);
        planet(body, x, y, size, [-0.7, -0.55, 0.62], bright);
        if (body.picture === "earth") {
          const month = clock * 0.12 + 5.4;
          planet({ picture: "moon", day: 90, lean: 0.1, air: NO_AIR }, x + Math.cos(month) * size * 1.05, y + Math.sin(month) * size * 0.3, size * 0.25, [-0.7, -0.55, 0.62], bright);
        }
      });
    }

    // Asteroids tumble by, the near ones larger and faster.
    start("rock");
    const small = kind === "hero" ? (wide < 1.5 ? 0.3 : 0.42) : wide < 2.6 ? 0.6 : 1;
    for (let i = 0; i < look.rocks; i++) {
      const near = chance(i + 31) ** 2;
      const size = (0.028 + near * 0.115) * small;
      const loop = wide + 0.6;
      const x = wrap(chance(i + 7) * loop - clock * (0.02 + near * 0.05) * (0.4 + small * 0.6), loop) - 0.3;
      const y = 0.06 + chance(i + 57) * 0.88 + 0.03 * Math.sin(clock * 0.2 + i);
      set("t", clock * (0.25 + chance(i + 77) * 0.5) * (i % 2 ? 1 : -1));
      set("seed", i * 3.7);
      set("light", -0.6, -0.6, 0.6);
      set("alpha", clear(x));
      quad(x, y, size);
    }

    // Meteors: each has its own rhythm, and falls from the upper right to the lower left.
    start("meteor");
    const falls = wide < 1.5 ? 4 : 5;
    for (let i = 0; i < falls; i++) {
      const every = 5.5 + i * 2.3;
      const turnNow = Math.floor((clock + i * 3.1) / every);
      const life = 2.1 + chance(turnNow * 7 + i) * 1.6;
      const past = (clock + i * 3.1) % every;
      if (past > life) continue;
      const go = past / life;
      const reach = kind === "hero" ? 0.75 : 1.9;
      const slant = kind === "hero" ? 0.5 + chance(turnNow + i * 17) * 0.25 : 0.2 + chance(turnNow + i * 17) * 0.16;
      const angle = Math.PI - slant;
      const from = wide * (0.56 + chance(turnNow * 3 + i * 5) * 0.66);
      const top = 0.06 + chance(turnNow * 5 + i * 11) * 0.42;
      const x = from + Math.cos(angle) * reach * go;
      const y = top + Math.sin(angle) * reach * go;
      const thick = (kind === "hero" ? 0.028 : 0.062) * (0.6 + chance(turnNow + i) * 0.9) * (wide < 1.5 ? 0.7 : 1);
      const ratio = 26;
      set("t", clock);
      set("seed", i + turnNow);
      set("ratio", ratio);
      set("alpha", Math.min(1, go * 6, (1 - go) * 3) * clear(x));
      // The head is one thickness away from the end of the strip.
      const half = (thick * ratio) / 2;
      quad(x - Math.cos(angle) * (half - thick), y - Math.sin(angle) * (half - thick), half, thick, angle);
    }
    canvas.dataset.ready = "true";
  }

  const tick = (now: number) => {
    frame = 0;
    if (stopped || !visible) return;
    // The heading rests while a camera tool runs, so that the tool keeps the whole computer.
    if (kind === "banner" && now - checked > 700) {
      checked = now;
      resting = cameraIsOn();
    }
    if (!resting) {
      const past = now - last;
      slow = past > 26 && past < 400 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 40 && quality > 0.6) {
        quality -= 0.2;
        slow = 0;
      }
      clock += Math.min(0.05, past / 1000 || 0);
      draw();
    }
    last = now;
    frame = requestAnimationFrame(tick);
  };

  // Pictures load, and the journey moves, only while it is near the screen.
  const watch = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !loaded) {
        loaded = true;
        PICTURES.forEach(load);
      }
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
    stopped = true;
    cancelAnimationFrame(frame);
    watch.disconnect();
    resize.disconnect();
    pictures.forEach((texture) => gl.deleteTexture(texture));
    Object.values(programs).forEach(({ result }) => gl.deleteProgram(result));
    gl.deleteBuffer(corners);
    gl.deleteBuffer(strokes);
  };
}
