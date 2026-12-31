import { sceneMotion, type SceneName } from "./story";

/**
 * A painted scene that moves. Each picture comes with a map (red: how near each point is,
 * green: water, blue: sky), so the camera can drift through it, water can ripple and clouds can pass.
 */

const vertex = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

const fragment = `precision highp float;
varying vec2 v;
uniform sampler2D a,am,b,bm;
uniform float mixer,time,fireA,fireB,flash,aspect;
uniform vec2 cam,focus,near;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float cloud(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
vec2 fit(vec2 uv,float x,float n){float r=aspect/(16./9.);vec2 s=(r>1.?vec2(1.,1./r):vec2(r,1.))*(.93-n);return (uv-.5)*s+vec2(clamp(x,s.x*.5+.03,.97-s.x*.5),r>1.?.5+(1.-1./r)*.12:.5);}
vec3 view(sampler2D tex,sampler2D map,vec2 uv,float fire){
  vec2 q=uv;
  for(int i=0;i<5;i++){float d=texture2D(map,vec2(q.x,1.-q.y)).r;q=uv+cam*(d-.45);}
  vec3 m=texture2D(map,vec2(q.x,1.-q.y)).rgb;
  float w=smoothstep(.35,.8,m.g);
  float near=1.-q.y;
  vec2 r=vec2(noise(vec2(q.x*18.,q.y*70.-time*1.1))-.5,noise(vec2(q.x*14.+4.,q.y*55.+time*.9))-.5);
  q+=r*w*vec2(.011,.018)*(.35+near);
  // Cloth, leaves and people in front sway a little, as in a light wind
  q+=(1.-w)*m.r*vec2(noise(vec2(q.x*5.+time*.55,q.y*4.))-.5,(noise(vec2(q.x*4.,time*.6))-.5)*.6)*.0075;
  vec3 c=texture2D(tex,vec2(q.x,1.-q.y)).rgb;
  float glint=pow(noise(vec2(q.x*46.+time*.5,q.y*170.-time*1.6)),7.);
  c+=w*glint*.95*c;
  float sky=smoothstep(.4,.85,m.b);
  float cl=cloud(vec2(q.x*2.6-time*.028,q.y*4.2))-.5;
  c*=1.+sky*cl*.48;
  float hot=smoothstep(.62,.95,c.r)*smoothstep(.12,.42,c.r-c.b);
  float fl=noise(vec2(q.x*7.,q.y*7.-time*2.4))*.6+noise(vec2(time*5.,q.x*3.))*.4;
  c+=c*hot*(fl-.42)*(.55+fire*.6);
  float mist=cloud(vec2(q.x*1.7+time*.02,q.y*3.-time*.008));
  c+=(1.-m.r)*(1.-sky)*smoothstep(.5,.9,mist)*.15;
  return c+flash*sky*vec3(.55,.62,.8);
}
void main(){
  vec2 uv=fit(v,focus.x,near.x),un=fit(v,focus.y,near.y);
  float edge=smoothstep(0.,1.,clamp(mixer*1.6-.3+(cloud(uv*3.)-.5)*.6,0.,1.));
  edge=mixer<=0.?0.:mixer>=1.?1.:edge;
  vec3 c=edge>=1.?view(b,bm,un,fireB):view(a,am,uv,fireA);
  if(edge>0.&&edge<1.)c=mix(c,view(b,bm,un,fireB),edge)+edge*(1.-edge)*vec3(.5,.28,.08);
  vec2 k=v-.5;c*=1.-dot(k,k)*.42;
  gl_FragColor=vec4(c,1.);
}`;

type Loaded = { image: WebGLTexture; map: WebGLTexture };
type Mote = { x: number; y: number; z: number; s: number; r: number };

export type SceneHandle = { show(name: SceneName): void; stop(): void };

export function startScene(
  stage: HTMLElement,
  picture: HTMLCanvasElement,
  air: HTMLCanvasElement,
  url: (file: string) => string,
  first: SceneName,
  onFail: () => void,
): SceneHandle | null {
  const gl = picture.getContext("webgl", { antialias: false, powerPreference: "low-power" });
  const pen = air.getContext("2d");
  if (!gl || !pen) return null;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  const uniform = Object.fromEntries(
    ["a", "am", "b", "bm", "mixer", "time", "fireA", "fireB", "flash", "aspect", "cam", "focus", "near"].map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  ["a", "am", "b", "bm"].forEach((name, unit) => gl.uniform1i(uniform[name], unit));

  const cache = new Map<SceneName, Promise<Loaded>>();
  const order: SceneName[] = [];
  let stopped = false;

  const texture = (file: string) =>
    new Promise<WebGLTexture>((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        if (stopped) return;
        const item = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, item);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        resolve(item);
      };
      image.onerror = () => reject(new Error(file));
      image.src = url(file);
    });

  const load = (name: SceneName) => {
    let entry = cache.get(name);
    if (!entry) {
      entry = Promise.all([texture(`${name}.webp`), texture(`${name}-map.webp`)]).then(([image, map]) => ({ image, map }));
      cache.set(name, entry);
      order.push(name);
      entry.catch(() => cache.delete(name));
    }
    return entry;
  };

  const fallback: SceneName = "tulsi";
  let current: SceneName = first;
  let wanted: SceneName = first;
  let showing: Loaded | null = null;
  let next: Loaded | null = null;
  let nextName: SceneName = first;
  let mixer = 0;
  // The camera moves in on one picture and away from the next
  let since = performance.now();
  let nextSince = since;
  let inward = true;
  const nearness = (from: number, way: boolean, now: number) => {
    const part = 1 - Math.exp(-(now - from) / 15000);
    return still.matches ? 0 : 0.17 * (way ? part : 1 - part);
  };

  const show = (name: SceneName) => {
    wanted = name;
    if (next || (showing && name === current)) return;
    load(name).then(
      (loaded) => {
        if (stopped || wanted !== name || next) return;
        if (!showing) {
          showing = loaded;
          current = name;
          seed();
          draw(performance.now());
          return;
        }
        if (name === current) return;
        next = loaded;
        nextName = name;
        mixer = 0;
        nextSince = performance.now();
        if (still.matches) finish();
      },
      () => {
        if (showing || stopped) return;
        if (name === fallback) onFail();
        else show(fallback);
      },
    );
  };

  const finish = () => {
    showing = next;
    current = nextName;
    next = null;
    mixer = 0;
    since = nextSince;
    inward = !inward;
    seed();
    // Keep the pictures of the last few scenes only.
    while (order.length > 4) {
      const old = order.findIndex((name) => name !== current && name !== wanted);
      if (old < 0) break;
      const [name] = order.splice(old, 1);
      cache.get(name)?.then((item) => {
        gl.deleteTexture(item.image);
        gl.deleteTexture(item.map);
      });
      cache.delete(name);
    }
    if (still.matches) draw(performance.now());
    if (wanted !== current) show(wanted);
  };

  let motes: Mote[] = [];
  let width = 0;
  let height = 0;
  const seed = () => {
    const kind = sceneMotion[current].weather;
    const count = { petals: 34, embers: 70, snow: 110, rain: 130, fireflies: 30, lamps: 22, motes: 46 }[kind];
    motes = Array.from({ length: Math.round(count * (width < 600 ? 0.55 : 1)) }, () => ({
      x: Math.random(), y: Math.random(), z: 0.35 + Math.random() * 0.65, s: Math.random() * 6.28, r: Math.random(),
    }));
  };

  const glow = document.createElement("canvas");
  glow.width = glow.height = 64;
  const g = glow.getContext("2d")!;
  const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, "rgba(255,240,190,1)");
  shade.addColorStop(0.25, "rgba(255,190,90,.55)");
  shade.addColorStop(1, "rgba(255,140,30,0)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 64, 64);

  const drawAir = (t: number, dt: number) => {
    pen.clearRect(0, 0, air.width, air.height);
    const { weather } = sceneMotion[current];
    const W = air.width, H = air.height, u = H / 520;
    pen.globalAlpha = 1;
    for (const m of motes) {
      const light = (size: number, alpha: number) => {
        pen.globalAlpha = Math.max(0, Math.min(1, alpha)) * (next ? 1 - mixer : 1);
        pen.drawImage(glow, m.x * W - size / 2, m.y * H - size / 2, size, size);
      };
      if (weather === "petals") {
        m.y += dt * (0.035 + m.z * 0.05);
        m.x += dt * Math.sin(t * 0.7 + m.s) * 0.03;
        pen.save();
        pen.globalAlpha = 0.85 * (next ? 1 - mixer : 1);
        pen.translate(m.x * W, m.y * H);
        pen.rotate(t * (0.4 + m.r) + m.s);
        pen.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * (0.8 + m.r) + m.s)));
        pen.fillStyle = m.r > 0.55 ? "#f7a21b" : m.r > 0.25 ? "#e8483f" : "#f6b7c4";
        pen.beginPath();
        pen.ellipse(0, 0, 6.5 * u * m.z, 4 * u * m.z, 0, 0, 6.28);
        pen.fill();
        pen.restore();
      } else if (weather === "snow") {
        m.y += dt * (0.03 + m.z * 0.05);
        m.x += dt * (0.012 + Math.sin(t * 0.5 + m.s) * 0.012);
        pen.globalAlpha = 0.25 + m.z * 0.6;
        pen.fillStyle = "#fff";
        pen.beginPath();
        pen.arc(m.x * W, m.y * H, 2.3 * u * m.z, 0, 6.28);
        pen.fill();
      } else if (weather === "rain") {
        m.y += dt * (1.1 + m.z * 0.7);
        m.x -= dt * 0.12;
        pen.globalAlpha = 0.1 + m.z * 0.16;
        pen.strokeStyle = "#dceaff";
        pen.lineWidth = u * m.z * 1.2;
        pen.beginPath();
        pen.moveTo(m.x * W, m.y * H);
        pen.lineTo(m.x * W + 3 * u, m.y * H - 26 * u * m.z);
        pen.stroke();
      } else if (weather === "embers") {
        m.y -= dt * (0.05 + m.z * 0.11);
        m.x += dt * (0.02 + Math.sin(t * 1.4 + m.s) * 0.035);
        light(13 * u * m.z, 0.35 + 0.65 * Math.abs(Math.sin(t * 3 + m.s)));
      } else if (weather === "fireflies") {
        m.x += dt * Math.sin(t * 0.35 + m.s) * 0.02;
        m.y += dt * Math.cos(t * 0.45 + m.s * 2) * 0.02;
        light(20 * u * m.z, Math.sin(t * 1.1 + m.s * 3));
      } else if (weather === "lamps") {
        m.y -= dt * 0.012 * m.z;
        light(17 * u * m.z, 0.3 + 0.35 * Math.sin(t * 1.6 + m.s));
      } else {
        m.x += dt * 0.008 * m.z;
        m.y += dt * Math.sin(t * 0.3 + m.s) * 0.008;
        light(9 * u * m.z, 0.28 + 0.32 * Math.sin(t * 0.9 + m.s));
      }
      if (m.y > 1.06) { m.y = -0.05; m.x = Math.random(); }
      if (m.y < -0.06) { m.y = 1.05; m.x = Math.random(); }
      if (m.x > 1.06) m.x = -0.05;
      if (m.x < -0.06) m.x = 1.05;
    }
    pen.globalAlpha = 1;
  };

  const resize = () => {
    const box = stage.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, box.width > 900 ? 1.25 : 1.5);
    width = box.width;
    height = box.height;
    for (const canvas of [picture, air]) {
      canvas.width = Math.max(1, Math.round(width * density));
      canvas.height = Math.max(1, Math.round(height * density));
    }
    if (showing) draw(performance.now());
  };

  let pointerX = 0, pointerY = 0, camX = 0, camY = 0, flash = 0;
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = stage.getBoundingClientRect();
    pointerX = (event.clientX - box.left) / box.width - 0.5;
    pointerY = (event.clientY - box.top) / box.height - 0.5;
  };
  const onLeave = () => { pointerX = pointerY = 0; };

  let last = performance.now();
  const start = last;
  function draw(now: number) {
    if (!showing || !gl) return;
    const t = (now - start) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    camX += (Math.sin(t * 0.27) * 0.024 + pointerX * 0.016 - camX) * Math.min(1, dt * 2.5);
    camY += (Math.cos(t * 0.21) * 0.011 - pointerY * 0.01 - camY) * Math.min(1, dt * 2.5);
    if (next) mixer = Math.min(1, mixer + dt / 2.2);
    flash = Math.max(0, flash - dt * 2.4);
    if (sceneMotion[current].storm && Math.random() < dt * 0.09) flash = 0.75;
    gl.viewport(0, 0, picture.width, picture.height);
    [showing.image, showing.map, (next ?? showing).image, (next ?? showing).map].forEach((item, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, item);
    });
    gl.uniform1f(uniform.mixer, next ? mixer : 0);
    gl.uniform1f(uniform.time, t % 3600);
    gl.uniform1f(uniform.fireA, sceneMotion[current].fire ?? 0);
    gl.uniform1f(uniform.fireB, sceneMotion[nextName].fire ?? 0);
    gl.uniform1f(uniform.flash, still.matches ? 0 : flash);
    gl.uniform1f(uniform.aspect, picture.width / picture.height);
    gl.uniform2f(uniform.cam, camX, camY);
    gl.uniform2f(uniform.focus, sceneMotion[current].focus ?? 0.5, sceneMotion[nextName].focus ?? 0.5);
    gl.uniform2f(uniform.near, nearness(since, inward, now), nearness(nextSince, !inward, now));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still.matches) drawAir(t, dt);
    if (next && mixer >= 1) finish();
  }

  let frame = 0;
  let visible = true;
  const tick = (now: number) => {
    frame = 0;
    draw(now);
    run();
  };
  const run = () => {
    if (!frame && visible && !document.hidden && !still.matches && !stopped) frame = requestAnimationFrame(tick);
  };
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
    onFail();
  };

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    watch.disconnect();
    size.disconnect();
    document.removeEventListener("visibilitychange", run);
    still.removeEventListener("change", run);
    stage.removeEventListener("pointermove", onPointer);
    stage.removeEventListener("pointerleave", onLeave);
    picture.removeEventListener("webglcontextlost", onLost);
  }

  const size = new ResizeObserver(resize);
  size.observe(stage);
  watch.observe(stage);
  document.addEventListener("visibilitychange", run);
  still.addEventListener("change", run);
  stage.addEventListener("pointermove", onPointer);
  stage.addEventListener("pointerleave", onLeave);
  picture.addEventListener("webglcontextlost", onLost);
  resize();
  show(first);
  run();
  return { show, stop };
}
