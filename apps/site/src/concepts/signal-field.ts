// Fine grooves follow eight bands. Each band occupies its share of the sample mentions.
const vertex = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec4 camera;
uniform vec2 focusBand;
uniform float aspect;
out vec2 sheet;
out vec3 position;
float square(float x) { return x*x; }
void main() {
  sheet = uv;
  float u = uv.x;
  float v = 2.0 * uv.y - 1.0;
  float turn = 0.55 + (2.40 + 0.55 * camera.w) * sin(4.50 * u - 0.67) - 0.95 * u + 0.42 * (1.0 - camera.w) * cos(5.0 * u + v);
  float flare = 0.27 + 0.15 * sin(3.7 * u + 0.4);
  float ridge = exp(-square((u - 0.62) / 0.215));
  float focus = exp(-square((uv.y - focusBand.x) / (focusBand.y + 0.08)));
  float vFan = v + 0.19 * sin(2.6 * v + 2.0 * u);
  // A broad section gathers into a tighter fold where callers select a review topic.
  float fold = vFan * flare * (1.0 - 0.23 * focus * ridge);
  vec3 p = vec3(
    mix(-1.33, 1.34, u) + 0.46 * fold * sin(turn) - 0.11 * ridge * v,
    0.47 * sin(6.65 * u - 2.70) + fold * cos(turn) + 0.055 * v * v,
    fold * sin(turn) + 0.31 * cos(5.2 * u - 1.3) + 0.15 * focus * ridge
  );
  p.y += 0.08 * (focusBand.x - 0.5) * ridge + 0.035 * focus * ridge;
  p.x += 0.065 * focus * ridge;
  p.y += 0.11 * sin(4.6 * u + v * 2.6) * (0.4 + ridge);
  p.y *= 0.79 + 0.21 * camera.w - 0.25 * camera.z;
  p.x += p.z * (0.19 + 0.20 * camera.x);
  p.y += p.z * (-0.38 + 0.21 * camera.y) + (camera.w - 1.0) * 0.06;
  position = p;
  float lens = 1.0 / (1.0 - 0.16 * p.z);
  gl_Position = vec4(p.x * 0.96 * lens, (p.y - 0.045) * clamp(aspect * 0.71, 1.0, 1.56) * lens,
                     -0.4 * p.z, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 sheet;
in vec3 position;
uniform vec2 focusBand;
uniform float edges[7];
uniform bool picking;
uniform float grooves;
uniform float sweep;
out vec4 color;
float square(float x) { return x*x; }
void main() {
  if (picking) {
    if (sheet.x < 0.07 || sheet.x > 0.95) discard;
    float id = 1.0;
    for (int group = 0; group < 7; group++) id += step(edges[group], sheet.y);
    color = vec4(id * (24.0/255.0), 0.0, 0.0, 1.0);
    return;
  }
  vec3 n = normalize(cross(dFdx(position), dFdy(position)));
  if (n.z < 0.0) n = -n;
  vec3 view = normalize(vec3(-0.15 * position.x, -0.15 * position.y, 1.0));
  vec3 reflected = reflect(-view, n);
  float u = sheet.x;
  float v = sheet.y;
  float picked = 1.0 - smoothstep(focusBand.y * 0.65, focusBand.y + 0.022, abs(v - focusBand.x));

  // Broad and narrow reflection cards give the folds a brushed foil finish.
  float broad = exp(-square((reflected.y - 0.25 + 0.52 * reflected.x) / 0.64));
  float edge = exp(-square((reflected.y + reflected.x * 0.48 - 0.38) / 0.15));
  float back = exp(-square((reflected.x - 0.60 + reflected.y * 0.20) / 0.39));
  float rim = pow(clamp(1.0 - abs(dot(n, view)), 0.0, 1.0), 2.1);
  float grooveCoord = v * grooves;
  float footprint = max(fwidth(grooveCoord), 0.11);
  float etched = 1.0 - smoothstep(0.01, clamp(footprint * 0.85, 0.21, 0.51), abs(fract(grooveCoord + 0.5) - 0.5));
  etched = mix(etched, 0.30, smoothstep(0.48, 1.75, footprint));
  float lip = 0.0;
  float gap = 0.0;
  for (int group = 0; group < 7; group++) {
    gap = max(gap, 1.0 - smoothstep(0.0008, 0.004 + fwidth(v), abs(v - edges[group] + 0.0035)));
    lip = max(lip, 1.0 - smoothstep(0.0004, 0.0026 + fwidth(v), abs(v - edges[group])));
  }
  float key = smoothstep(-0.1, 0.72, u);
  vec3 graphite = vec3(0.040, 0.090, 0.108);
  vec3 petrol = vec3(0.072, 0.51, 0.41);
  vec3 lilac = vec3(0.61, 0.62, 0.79);
  vec3 glint = mix(petrol, lilac, smoothstep(-0.20, 0.72, reflected.x));
  vec3 pearl = mix(vec3(0.66, 0.91, 0.83), vec3(0.90, 0.90, 1.00), smoothstep(0.12, 0.80, u));
  vec3 surface = graphite * (0.25 + 0.48 * broad) + glint * (0.067 + 0.18 * broad + 0.16 * back);
  surface += pearl * (0.17 * edge + 0.11 * rim);
  float strands = 0.12 + 0.62 * broad + 0.39 * edge + 0.44 * back + 0.60 * rim;
  float stroke = etched * strands * (0.58 + 0.67 * picked) + lip * (0.14 + 0.10 * broad);
  float brush = 0.90 + 0.10 * cos(floor(grooveCoord + 0.5) * 2.413);
  float pass = exp(-square((u - sweep) / 0.12)) * picked;
  vec3 ink = (surface + mix(glint, pearl, 0.32 + 0.52 * edge) * stroke * brush) * (1.0 - 0.49 * gap);
  ink += pearl * (0.065 + 0.32 * pass) * picked * (0.4 + edge + etched);
  ink += vec3(0.87, 0.97, 0.89) * picked * (0.33 * edge + 0.18 * rim + 0.11 * lip);
  float selRim = 1.0 - smoothstep(0.001, 0.0035 + fwidth(v), abs(abs(v - focusBand.x) - focusBand.y));
  ink = mix(ink, vec3(0.52, 0.99, 0.81), 0.73 * selRim);
  ink += vec3(0.035, 0.18, 0.13) * picked * (0.6 + etched + 0.5 * edge);
  float endFade = smoothstep(0.0, 0.18, u) * (1.0 - smoothstep(0.86, 1.0, u));
  color = vec4(ink * (0.68 + 0.32 * key), endFade);
}`;

export interface SignalPose {
  x: number;
  y: number;
  scroll: number;
  opening: number;
  band: number;
  half: number;
  sweep: number;
}

export function prepareField(canvas: HTMLCanvasElement, edges: number[]) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: true,
  });
  if (!gl) return;
  function compile(kind: number, source: string) {
    const shader = gl!.createShader(kind);
    if (!shader) return null;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) return shader;
    gl!.deleteShader(shader);
    return null;
  }
  const program = gl.createProgram();
  const vert = compile(gl.VERTEX_SHADER, vertex);
  const frag = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vert || !frag || !program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    gl.deleteProgram(program);
    return;
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const cols = 128,
    rows = 64;
  const vertices = new Float32Array((cols + 1) * (rows + 1) * 2);
  const indices = new Uint16Array(cols * rows * 6);
  let index = 0;
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      const i = y * (cols + 1) + x;
      vertices[i * 2] = x / cols;
      vertices[i * 2 + 1] = y / rows;
      if (x === cols || y === rows) continue;
      indices.set(
        [i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1],
        index,
      );
      index += 6;
    }
  }
  const points = gl.createBuffer();
  const triangles = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const uv = gl.getAttribLocation(program, "uv");
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform1fv(gl.getUniformLocation(program, "edges[0]"), edges);
  const camera = gl.getUniformLocation(program, "camera");
  const band = gl.getUniformLocation(program, "focusBand");
  const sweep = gl.getUniformLocation(program, "sweep");
  const aspect = gl.getUniformLocation(program, "aspect");
  const grooves = gl.getUniformLocation(program, "grooves");
  const picking = gl.getUniformLocation(program, "picking");
  const pixel = new Uint8Array(4);
  return {
    resize(width: number, height: number, ratio: number) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(aspect, width / height);
      gl.uniform1f(grooves, Math.min(176, Math.max(80, height * 0.35)));
    },
    draw(pose: SignalPose) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(camera, pose.x, pose.y, pose.scroll, pose.opening);
      gl.uniform2f(band, pose.band, pose.half);
      gl.uniform1f(sweep, pose.sweep);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
    pick(u: number, v: number) {
      const x = Math.floor(u * canvas.width),
        y = canvas.height - 1 - Math.floor(v * canvas.height);
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return -1;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x, y, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(picking, 1);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      gl.uniform1i(picking, 0);
      gl.disable(gl.SCISSOR_TEST);
      return pixel[3] >= 245 ? Math.round(pixel[0] / 24) - 1 : -1;
    },
    dispose() {
      gl.deleteBuffer(points);
      gl.deleteBuffer(triangles);
      gl.deleteProgram(program);
    },
  };
}
