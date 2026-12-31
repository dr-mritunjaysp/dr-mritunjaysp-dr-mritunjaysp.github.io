import { program } from "../../gl";

const corner = `#version 300 es
in vec2 a; out vec2 p; void main() { p = a; gl_Position = vec4(a, 0., 1.); }`;

/** A ball seen straight on, wrapped in NASA's pictures: daylight on one side, city lights on the other. */
const surface = `#version 300 es
precision highp float;
in vec2 p; out vec4 ink;
uniform sampler2D day, lights;
uniform mat3 view;
uniform float reach, time, detail, soft;
const float PI = 3.14159265;
float grain(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 at = p * reach;
  float r = length(at);
  vec3 sun = normalize(vec3(-.86, .2, .3));
  // The air: a thin bright rim that fades outwards, stronger towards the sun.
  float side = .5 + .5 * dot(at / max(r, .001), normalize(sun.xy));
  vec3 airy = mix(vec3(.16, .3, 1.), vec3(.35, .72, 1.), side);
  float halo = exp(-max(r - 1., 0.) * 7.) * (.25 + .6 * side) * smoothstep(1.18, 1., r);
  vec4 outside = vec4(airy * halo, halo * .55);
  if (r >= 1. + soft) { ink = outside; return; }

  vec3 n = vec3(at, sqrt(max(0., 1. - r * r)));
  vec3 g = view * n;
  vec2 uv = vec2(atan(g.y, g.x) / (2. * PI) + .5, .5 - asin(clamp(g.z, -1., 1.)) / PI);
  vec3 land = textureLod(day, uv, detail).rgb;
  float water = smoothstep(.02, .14, land.b - land.r) * (1. - smoothstep(.5, .8, land.r));
  float height = dot(n, sun);
  float light = smoothstep(-.12, .42, height);
  vec3 daylight = pow(land, vec3(.82)) * vec3(1.18, 1.13, 1.08) + water * vec3(.0, .035, .09);
  float shine = pow(max(0., dot(reflect(-sun, n), vec3(0., 0., 1.))), 26.) * water;
  vec3 colour = daylight * light + vec3(1., .86, .66) * shine * .5;
  colour += land * vec3(.13, .2, .42) * (1. - light) + vec3(.008, .018, .06) * (1. - light);
  // A warm line where day turns to night.
  colour += vec3(.5, .2, .08) * exp(-pow((height - .02) * 9., 2.)) * .09;
  float town = textureLod(lights, uv, detail).r;
  float blink = .82 + .36 * grain(floor(uv * vec2(1024., 512.)) + floor(time * 1.5)) ;
  colour += (vec3(1., .68, .3) * town * 1.5 + vec3(1., .95, .8) * pow(town, 3.)) * blink * (1. - smoothstep(-.05, .45, height));
  float rim = pow(1. - n.z, 2.6);
  colour = mix(colour, airy, rim * (.25 + .6 * side));
  float edge = 1. - smoothstep(1. - soft, 1. + soft, r);
  ink = mix(outside, vec4(colour, 1.), edge);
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
