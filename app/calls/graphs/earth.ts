import { program } from "../../gl";

const corner = `#version 300 es
in vec2 a; out vec2 p; void main() { p = a; gl_Position = vec4(a, 0., 1.); }`;

/**
 * The real Earth seen straight on, from satellite pictures: sunlight from the upper left, mountains that
 * throw shade, a sea that shines, drifting clouds with their shadows, and city lights on the night side.
 */
const surface = `#version 300 es
precision highp float;
in vec2 p; out vec4 ink;
uniform sampler2D day, lights, clouds, height;
uniform mat3 view;
uniform float reach, time, detail, soft;
const float PI = 3.14159265;
const vec3 sun = vec3(-.6, .4, .6928);
vec2 onMap(vec3 g) { return vec2(atan(g.y, g.x) / (2. * PI) + .5, .5 - asin(clamp(g.z, -1., 1.)) / PI); }
void main() {
  vec2 at = p * reach;
  float r = length(at);
  float side = .5 + .5 * dot(at / max(r, .001), normalize(sun.xy));
  vec3 sky = mix(vec3(.12, .25, .75), vec3(.36, .66, 1.), side);
  float off = max(r - 1., 0.);
  float halo = (exp(-off * 16.) * .55 + exp(-off * 60.) * .45) * (.12 + .88 * side * side) * smoothstep(1.18, 1.02, r);
  vec4 outside = vec4(sky * halo, halo * .5);
  if (r >= 1. + soft) { ink = outside; return; }

  vec3 n = vec3(at, sqrt(max(0., 1. - r * r)));
  vec3 g = view * n;
  vec2 uv = onMap(g);
  // Towards the edge one pixel covers more ground.
  float level = detail - .7 * log2(max(n.z, .08));
  vec3 ground = textureLod(day, uv, level).rgb;
  float water = smoothstep(.0, .05, ground.b * .8 + .015 - max(ground.r, ground.g));

  // Slopes from the heights, for hills lit on one side.
  vec2 dot1 = vec2(1. / 2048., 1. / 1024.) * exp2(max(level, 0.));
  float h = textureLod(height, uv, level).r;
  float east = textureLod(height, uv + vec2(dot1.x, 0.), level).r - h;
  float north = textureLod(height, uv - vec2(0., dot1.y), level).r - h;
  vec3 e = normalize(vec3(-g.y, g.x, 0.00001));
  vec3 slope = transpose(view) * (e * east + cross(g, e) * north);
  vec3 lean = normalize(n - slope * 7. / exp2(max(level, 0.)));

  float height0 = dot(n, sun);
  float light = smoothstep(-.1, .3, height0) * (.32 + .82 * max(dot(lean, sun), 0.));
  vec3 turn = vec3(time * .0022, 0., 0.);
  float cover = textureLod(clouds, uv + turn.xy, level).r;
  float shade = textureLod(clouds, uv + turn.xy + vec2(.0035, .003), level + 1.).r;

  vec3 soil = pow(ground, vec3(.86)) * vec3(1.36, 1.31, 1.22);
  vec3 sea = ground * vec3(.75, .95, 1.05) + vec3(.004, .022, .06);
  vec3 colour = mix(soil, sea, water) * light * (1. - .5 * shade);
  float gleam = max(0., dot(reflect(-sun, n), vec3(0., 0., 1.)));
  colour += vec3(1., .9, .74) * (pow(gleam, 60.) * .42 + pow(gleam, 9.) * .1) * water * (1. - cover);

  float night = 1. - smoothstep(-.12, .16, height0);
  colour += ground * vec3(.035, .055, .12) * night;
  float town = textureLod(lights, uv, detail).r;
  colour += (vec3(1., .66, .3) * town * 1.1 + vec3(1., .92, .76) * town * town * town) * night * (1. - .7 * cover);

  // The clouds turn warm where the sun sets.
  float dusk = exp(-pow((height0 - .08) * 7., 2.));
  vec3 white = mix(vec3(1.), vec3(1., .72, .5), dusk * .7) * (smoothstep(-.12, .4, height0) * (.55 + .5 * max(height0, 0.)) + .02);
  colour = mix(colour, white, cover * .88);

  // Air: a blue veil that thickens towards the edge on the day side.
  float rim = 1. - n.z;
  float lit = smoothstep(-.25, .35, height0);
  colour = mix(colour, sky * 1.05, clamp(pow(rim, 2.4) * .85 + .035, 0., 1.) * lit);
  colour += sky * pow(rim, 5.) * .5 * (.12 + side * side);
  float edge = 1. - smoothstep(1. - soft, 1. + soft, r);
  ink = mix(outside, vec4(min(colour, 1.), 1.), edge);
}`;

/** The canvas holds this many globe radiuses from its middle to its side. */
export const REACH = 1.2;

export type Earth = { canvas: HTMLCanvasElement; ready: () => number; paint: (size: number, lon: number, lat: number, time: number) => void; stop: () => void };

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
  let [left, since, lost] = [4, 0, false];
  ["day", "lights", "clouds", "height"].forEach((name, unit) => {
    gl.uniform1i(at(name), unit);
    const picture = new Image();
    picture.onload = () => {
      if (lost) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      // The grey pictures need one number a dot, which saves memory on phones.
      gl.texImage2D(gl.TEXTURE_2D, 0, unit ? gl.R8 : gl.RGBA, unit ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, picture);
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
    canvas,
    /** Milliseconds since all pictures arrived, 0 before. */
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
    },
    stop() { lost = true; canvas.remove(); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
