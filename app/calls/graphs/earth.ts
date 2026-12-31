import { program } from "../../gl";

const corner = `#version 300 es
in vec2 a; out vec2 p; void main() { p = a; gl_Position = vec4(a, 0., 1.); }`;

/** A ball seen straight on: NASA's real Earth at night in violet light, its land set with points of light, its edge glowing. */
const surface = `#version 300 es
precision highp float;
in vec2 p; out vec4 ink;
uniform sampler2D day, lights;
uniform mat3 view;
uniform float reach, time, detail, soft;
const float PI = 3.14159265, ROWS = 96.;
float grain(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
vec2 onMap(float lon, float lat) { return vec2(lon / (2. * PI) + .5, .5 - lat / PI); }
float isLand(vec3 c) { return smoothstep(0., .05, max(c.r, c.g) - c.b * .8 - .015); }
void main() {
  vec2 at = p * reach;
  float r = length(at);
  // The brightest part of the edge travels round slowly.
  float head = 1.9 + time * .35;
  float beam = pow(.5 + .5 * cos(atan(at.y, at.x) - head), 3.);
  vec3 violet = mix(vec3(.45, .27, 1.), vec3(.78, .6, 1.), beam);
  float off = max(r - 1., 0.);
  float halo = (exp(-off * 13.) * (.34 + .4 * beam) + exp(-off * 55.) * (.4 + .6 * beam)) * smoothstep(1.18, 1.02, r);
  vec4 outside = vec4(mix(violet, vec3(1.), exp(-off * 90.) * beam) * halo, halo * .6);
  if (r >= 1. + soft) { ink = outside; return; }

  vec3 n = vec3(at, sqrt(max(0., 1. - r * r)));
  vec3 g = view * n;
  float lat = asin(clamp(g.z, -1., 1.)), lon = atan(g.y, g.x);
  vec2 uv = onMap(lon, lat);
  vec3 ground = textureLod(day, uv, detail).rgb;
  float land = isLand(ground);
  float lit = .55 + .45 * clamp(dot(n, normalize(vec3(-.5, .65, .6))), 0., 1.);
  vec3 colour = mix(vec3(.028, .03, .1), vec3(.06, .035, .17), r * r);
  colour += ground * mix(vec3(.12, .16, .5), vec3(.62, .56, .95), land) * lit;

  // One point of light for each step of a grid that keeps its spacing towards the poles.
  float row = floor(lat / PI * ROWS) + .5;
  float middle = row * PI / ROWS;
  float around = max(3., floor(2. * ROWS * cos(middle)));
  float place = floor((lon / (2. * PI) + .5) * around) + .5;
  float across = (place / around - .5) * 2. * PI;
  float gap = length(vec2((lon - across) * cos(middle), lat - middle)) * ROWS / PI;
  float blur = clamp(soft * ROWS / PI / max(n.z, .25), .04, .5);
  float point = 1. - smoothstep(.24 - blur * .5, .24 + blur, gap);
  float shimmer = .55 + .45 * sin(time * (1. + grain(vec2(row, place))) + grain(vec2(place, row)) * 6.28);
  float onLand = isLand(textureLod(day, onMap(across, middle), 2.).rgb);
  colour += mix(vec3(.55, .45, 1.), vec3(.86, .76, 1.), shimmer) * point * onLand * (.3 + .6 * shimmer) * smoothstep(0., .35, n.z);

  float town = textureLod(lights, uv, detail).r;
  colour += (vec3(1., .72, .42) * town + vec3(1., .94, .86) * pow(town, 3.)) * (.85 + .15 * shimmer);

  float rim = 1. - n.z;
  colour += violet * (pow(rim, 2.2) * (.3 + .5 * beam) + pow(rim, 9.) * (.5 + .9 * beam));
  float edge = 1. - smoothstep(1. - soft, 1. + soft, r);
  ink = mix(outside, vec4(min(colour, 1.), 1.), edge);
}`;

/** The canvas holds this many globe radiuses from its middle to its side. */
export const REACH = 1.2;

export type Earth = { ready: () => number; paint: (size: number, lon: number, lat: number, time: number) => HTMLCanvasElement; stop: () => void };

/** Undefined where the device has no WebGL 2: the drawn globe stays then. */
export function earth(place: (name: string) => string, loaded: () => void): Earth | undefined {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return undefined;
  const { result, at } = program(gl, corner, surface);
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) return undefined;
  gl.useProgram(result);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  let [left, since, lost] = [2, 0, false];
  ["day", "lights"].forEach((name, unit) => {
    gl.uniform1i(at(name), unit);
    const picture = new Image();
    picture.onload = () => {
      if (lost) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      left -= 1;
      if (!left) { since = performance.now(); loaded(); }
    };
    picture.src = place(`earth-${name}`);
  });
  canvas.addEventListener("webglcontextlost", () => { lost = true; });
  const spots = { view: at("view"), reach: at("reach"), time: at("time"), detail: at("detail"), soft: at("soft") };

  return {
    /** Milliseconds since both pictures arrived, 0 before. */
    ready: () => (left || lost ? 0 : performance.now() - since + 1),
    paint(size, lon, lat, time) {
      const side = Math.round(size);
      if (canvas.width !== side) canvas.width = canvas.height = side;
      gl.viewport(0, 0, side, side);
      const [l, f] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
      const [sl, cl, sf, cf] = [Math.sin(l), Math.cos(l), Math.sin(f), Math.cos(f)];
      gl.uniformMatrix3fv(spots.view, false, [-sl, cl, 0, -sf * cl, -sf * sl, cf, cf * cl, cf * sl, sf]);
      const radius = side / 2 / REACH;
      gl.uniform1f(spots.reach, REACH);
      gl.uniform1f(spots.time, time / 1000);
      gl.uniform1f(spots.soft, 0.75 / radius);
      gl.uniform1f(spots.detail, Math.max(0, Math.log2(2048 / (2 * Math.PI * radius))));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    stop() { lost = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
