import type archive from "./linen-signals.json";

type RecordEntry = (typeof archive)[keyof typeof archive];
type Point = { x: number; y: number };
type Project = (x: number, radius: number, angle: number) => Point;
export type DrumPose = { position: number; x: number; y: number; zoom: number };

const TAU = Math.PI * 2;
const W = 1024;
const H = 204;
const QUARTER_CURVE = 0.5522847498;
const radius = 1.0;
const mono = "'SFMono-Regular', Menlo, Consolas, monospace";
const sans =
  "'Apple SD Gothic Neo', 'Malgun Gothic', -apple-system, sans-serif";
const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
const gray = (v: number, blue = 0) =>
  `rgb(${v} ${v + blue * 0.32} ${v + blue})`;

function path(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}

function faceSpace(
  ctx: CanvasRenderingContext2D,
  origin: Point,
  right: Point,
  bottom: Point,
  w: number,
  h: number,
) {
  ctx.transform(
    (right.x - origin.x) / w,
    (right.y - origin.y) / w,
    (bottom.x - origin.x) / h,
    (bottom.y - origin.y) / h,
    origin.x,
    origin.y,
  );
}

// The plate artwork is continuous with the material. The print, grain and etching
// rotate in plate coordinates, while the reflected studio light stays in world space.
function machinePlate(entry: RecordEntry, index: number) {
  const texture = document.createElement("canvas");
  texture.width = W;
  texture.height = H;
  const ctx = texture.getContext("2d");
  if (!ctx) return texture;
  let seed = 83;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const gradient = ctx.createLinearGradient(0, 0, W, H * 0.65);
  for (const [stop, value] of [
    [0, 111],
    [0.07, 142],
    [0.23, 184],
    [0.46, 207],
    [0.55, 202],
    [0.72, 162],
    [0.92, 128],
    [1, 108],
  ])
    gradient.addColorStop(stop, gray(value, 3));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 0.5) {
    const shade = noise() > 0.48 ? "255,255,250" : "8,9,12";
    ctx.fillStyle = `rgba(${shade},${noise() * 0.038})`;
    ctx.fillRect(0, y, W, 0.55);
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = `rgba(${shade},${noise() * 0.056})`;
      ctx.fillRect(noise() * W, y, 10 + noise() * 180, 0.7);
    }
  }

  // An oversized signal and a fine original-record inscription read at different distances.
  ctx.fillStyle = "#303137";
  ctx.font = `500 17px ${mono}`;
  ctx.fillText("PAVY  /  SMART CRM", 38, 35);
  ctx.textAlign = "right";
  ctx.fillText(`#${entry.reviewId}`, W - 39, 35);
  ctx.textAlign = "left";
  let size = 93;
  ctx.font = `700 ${size}px ${sans}`;
  while (ctx.measureText(entry.label).width > W - 205 && size > 40)
    ctx.font = `700 ${--size}px ${sans}`;
  ctx.fillStyle = "rgba(255,255,255,.40)";
  ctx.fillText(entry.label, 35, 133);
  ctx.fillStyle = "#15161a";
  ctx.fillText(entry.label, 35, 131.5);
  const labelWidth = ctx.measureText(entry.label).width;
  if (labelWidth < W - 248) {
    ctx.textAlign = "right";
    ctx.font = `500 33px ${mono}`;
    ctx.fillStyle = "rgba(28,29,34,.83)";
    ctx.fillText(String(entry.count), W - 80, 108);
    ctx.font = `500 16px ${sans}`;
    ctx.fillText("관련 리뷰", W - 80, 132);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#303137";
  ctx.font = `500 20px ${sans}`;
  ctx.fillText(entry.quote, 39, 172);
  ctx.textAlign = "right";
  ctx.font = `500 22px ${mono}`;
  ctx.fillText(`${String(index + 1).padStart(2, "0")} / 08`, W - 39, 171);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(10,10,14,.70)";
  ctx.fillRect(W - 45, 72, 6, 53);
  ctx.fillStyle = "rgba(232,230,225,.65)";
  ctx.fillRect(W - 39, 72, 1.4, 53);
  return texture;
}

// Sample an angular studio environment: broad silk, a narrow overhead strip,
// a black flag through the lower half, and a restrained cool bounce below.
function metal(angle: number) {
  const a = Math.atan2(Math.sin(angle), Math.cos(angle));
  const lobe = (center: number, width: number) =>
    Math.exp(-((a - center) ** 2) / (2 * width ** 2));
  return (
    33 +
    91 * lobe(0.49, 0.5) +
    93 * lobe(1.04, 0.115) +
    64 * lobe(1.65, 0.32) +
    92 * lobe(-0.42, 0.15) +
    41 * lobe(-1.31, 0.16)
  );
}

function sleeve(
  ctx: CanvasRenderingContext2D,
  project: Project,
  from: number,
  to: number,
  firstRadius: number,
  lastRadius: number,
  pitch: number,
  reflectance = 1,
  tint = 0,
) {
  // A cylinder section has an exact orthographic silhouette. Two quarter-ellipse
  // Béziers and an angular environment ramp replace thousands of polygon strips.
  function arc(x: number, r: number, reverse: boolean) {
    const sign = reverse ? -1 : 1;
    const center = project(x, 0, 0);
    const front = project(x, r, pitch);
    const pole = project(x, r, pitch + (sign * Math.PI) / 2);
    const dx = front.x - center.x,
      dy = front.y - center.y;
    const vx = pole.x - center.x,
      vy = pole.y - center.y;
    if (reverse) ctx.lineTo(center.x - vx, center.y - vy);
    else ctx.moveTo(center.x - vx, center.y - vy);
    ctx.bezierCurveTo(
      center.x - vx + dx * QUARTER_CURVE,
      center.y - vy + dy * QUARTER_CURVE,
      front.x - vx * QUARTER_CURVE,
      front.y - vy * QUARTER_CURVE,
      front.x,
      front.y,
    );
    ctx.bezierCurveTo(
      front.x + vx * QUARTER_CURVE,
      front.y + vy * QUARTER_CURVE,
      pole.x + dx * QUARTER_CURVE,
      pole.y + dy * QUARTER_CURVE,
      pole.x,
      pole.y,
    );
  }
  const top = project(from, firstRadius, pitch + Math.PI / 2);
  const bottom = project(from, firstRadius, pitch - Math.PI / 2);
  const ramp = ctx.createLinearGradient(bottom.x, bottom.y, top.x, top.y);
  for (let i = 0; i <= 28; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 28;
    ramp.addColorStop(
      (Math.sin(angle) + 1) / 2,
      gray(clamp(metal(angle + pitch) * reflectance, 2, 248), tint + 2),
    );
  }
  ctx.beginPath();
  arc(from, firstRadius, false);
  arc(to, lastRadius, true);
  ctx.closePath();
  ctx.fillStyle = ramp;
  ctx.fill();
}

function plate(
  ctx: CanvasRenderingContext2D,
  project: Project,
  angle: number,
  texture: HTMLCanvasElement,
  step: number,
  facing: number,
) {
  const high = angle + step / 2;
  const low = angle - step / 2;
  const left = -2.08;
  const right = 1.91;
  const corners = [
    project(left, radius, high),
    project(right, radius, high),
    project(right, radius, low),
    project(left, radius, low),
  ];
  ctx.save();
  faceSpace(ctx, corners[0], corners[1], corners[3], W, H);
  ctx.drawImage(texture, 0, 0);
  const a = Math.atan2(Math.sin(angle), Math.cos(angle));
  // Specular highlights are continuous across the engraved facets and change
  // direction with the plate normal. The lower return falls into the black flag.
  const topBounce = Math.max(0, Math.sin(a)) * 0.06;
  const flagged =
    0.095 +
    Math.pow(1 - facing, 0.64) * 0.98 +
    Math.max(0, -Math.sin(a)) * 0.49;
  ctx.fillStyle = `rgba(4,6,12,${clamp(flagged - topBounce, 0.015, 0.91)})`;
  ctx.fillRect(0, 0, W, H);
  const light = ctx.createLinearGradient(0, 0, W, H);
  light.addColorStop(0, "rgba(4,4,8,.21)");
  light.addColorStop(0.2, "rgba(148,154,175,.02)");
  light.addColorStop(0.49, `rgba(255,250,238,${0.02 + topBounce})`);
  light.addColorStop(0.77, "rgba(49,46,81,.05)");
  light.addColorStop(1, "rgba(4,4,8,.26)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(15,16,20,.85)";
  ctx.fillRect(0, H - 5.8, W, 5.8);
  ctx.fillStyle = `rgba(235,232,225,${0.25 + facing * 0.29})`;
  ctx.fillRect(0, 0, W, 1.7);
  ctx.fillStyle = "rgba(255,255,255,.11)";
  ctx.fillRect(0, H - 6.8, W, 0.9);
  ctx.restore();
}

function endFace(
  ctx: CanvasRenderingContext2D,
  project: Project,
  x: number,
  r: number,
  spin: number,
) {
  ctx.save();
  const origin = project(x, 0, 0);
  const right = project(x, r, Math.PI);
  const down = project(x, r, -Math.PI / 2);
  faceSpace(ctx, origin, right, down, 1, 1);
  function disc(size: number, fill: string | CanvasGradient) {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function ring(size: number, color: string, width: number) {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, TAU);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  const discLight = ctx.createLinearGradient(-0.8, -1, 0.65, 0.9);
  for (const [offset, color] of [
    [0, "#dfdfdc"],
    [0.19, "#b1b2b6"],
    [0.39, "#70727a"],
    [0.58, "#34363d"],
    [0.73, "#61636d"],
    [0.9, "#3e3f47"],
    [1, "#71737c"],
  ] as const)
    discLight.addColorStop(offset, color);
  disc(1, discLight);
  const reflection = ctx.createConicGradient(-0.9, 0, 0);
  for (const [offset, color] of [
    [0, "rgba(10,11,18,.34)"],
    [0.14, "rgba(24,23,34,.14)"],
    [0.21, "rgba(237,234,225,.46)"],
    [0.31, "rgba(56,56,66,.19)"],
    [0.46, "rgba(11,12,16,.33)"],
    [0.61, "rgba(8,9,14,.51)"],
    [0.73, "rgba(226,227,235,.32)"],
    [0.81, "rgba(110,109,124,.11)"],
    [1, "rgba(10,11,18,.34)"],
  ] as const)
    reflection.addColorStop(offset, color);
  disc(1, reflection);
  for (let n = 0; n < 77; n++) {
    const size = 0.49 + n * 0.0064;
    ring(
      size,
      n % 3 === 0 ? "rgba(245,245,243,.14)" : "rgba(0,0,0,.17)",
      0.0028,
    );
  }
  ring(0.986, "rgba(238,239,244,.73)", 0.008);
  ring(0.964, "rgba(24,26,31,.83)", 0.014);
  ring(0.938, "rgba(222,222,226,.60)", 0.005);
  for (let tick = 0; tick < 64; tick++) {
    const a = (tick * TAU) / 64 + spin;
    const major = tick % 8 === 0;
    const ri = major ? 0.835 : tick % 2 === 0 ? 0.88 : 0.904;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * ri, Math.sin(a) * ri);
    ctx.lineTo(Math.cos(a) * 0.924, Math.sin(a) * 0.924);
    ctx.lineWidth = major ? 0.014 : 0.0065;
    ctx.strokeStyle = tick === 0 ? "#ff4b24" : "rgba(20,21,26,.80)";
    ctx.stroke();
  }
  // Recessed spindle, three countersunk fasteners and a single registration mark.
  ring(0.77, "rgba(0,0,0,.48)", 0.011);
  ring(0.754, "rgba(220,222,225,.39)", 0.007);
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * TAU) / 3 + 0.32;
    ctx.save();
    ctx.translate(Math.cos(a) * 0.633, Math.sin(a) * 0.633);
    disc(0.051, "#33353c");
    ring(0.049, "#a4a5ac", 0.007);
    disc(0.034, "#191a1f");
    ctx.rotate(a);
    ctx.fillStyle = "#777982";
    ctx.fillRect(-0.021, -0.0045, 0.042, 0.009);
    ctx.restore();
  }
  ring(0.49, "#b0b0b7", 0.012);
  disc(0.47, "#17191e");
  const inlet = ctx.createLinearGradient(-0.43, -0.35, 0.3, 0.4);
  inlet.addColorStop(0, "#787983");
  inlet.addColorStop(0.34, "#242630");
  inlet.addColorStop(0.7, "#191a22");
  inlet.addColorStop(1, "#707077");
  disc(0.443, inlet);
  disc(0.373, "#101116");
  ring(0.357, "#2b2c34", 0.013);
  ctx.save();
  ctx.rotate(spin);
  ctx.fillStyle = "#f4502d";
  ctx.fillRect(0.782, -0.025, 0.155, 0.05);
  ctx.restore();
  ctx.restore();
}

export function createDrumPainter(
  canvas: HTMLCanvasElement,
  records: RecordEntry[],
) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return null;
  const panels = records.map(machinePlate);
  let width = 0;
  let height = 0;
  let density = 0;

  return (pose: DrumPose) => {
    const size = canvas.getBoundingClientRect();
    if (size.width <= 0 || size.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (size.width !== width || size.height !== height || density !== dpr) {
      width = size.width;
      height = size.height;
      density = dpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const small = width < 620;
    const yaw = (small ? 0.52 : 0.47) + pose.x * 0.095;
    const pitch = 0.185 + pose.y * 0.077;
    const roll = -0.195 + pose.x * 0.018;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const cr = Math.cos(roll),
      sr = Math.sin(roll);
    const scale =
      Math.min(width / (small ? 5.47 : 5.48), height / 2.65) *
      (1 + pose.zoom * 0.15);
    const centerX = width * 0.492;
    const centerY = height * 0.505;
    const project: Project = (x, r, a) => {
      const y = r * Math.sin(a),
        z = r * Math.cos(a);
      const u = cy * x - sy * z;
      const v = sy * sp * x - cp * y + cy * sp * z;
      return {
        x: centerX + scale * (cr * u - sr * v),
        y: centerY + scale * (sr * u + cr * v),
      };
    };
    const lightPitch = Math.atan2(sp, cy * cp);
    const step = TAU / records.length;
    const spin = 0.14 - pose.position * step;
    const collar = (
      from: number,
      to: number,
      a: number,
      b: number,
      reflectance: number,
      blue = 0,
    ) => sleeve(ctx, project, from, to, a, b, lightPitch, reflectance, blue);

    collar(-2.61, -2.54, 0.69, 0.77, 0.56);
    collar(-2.54, -2.46, 0.77, 0.77, 0.71);
    collar(-2.46, -2.42, 0.77, 0.87, 0.44);
    collar(-2.42, -2.34, 0.94, 1.012, 0.95);
    collar(-2.34, -2.16, 1.012, 1.012, 0.92);
    collar(-2.16, -2.095, 1.012, 0.99, 1.12);
    collar(-2.095, -2.07, 0.99, 0.99, 0.28);
    for (const start of [-2.315, -2.275, -2.235])
      collar(start, start + 0.009, 1.017, 1.017, 0.48);
    // The turned shoulder closes the spaces between the circular rim and the
    // octagon. It becomes visible at the corners as the drum turns.
    ctx.save();
    faceSpace(
      ctx,
      project(-2.07, 0, 0),
      project(-2.07, 0.99, Math.PI),
      project(-2.07, 0.99, -Math.PI / 2),
      1,
      1,
    );
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, TAU);
    const shoulder = ctx.createLinearGradient(0, -1, 0, 1);
    shoulder.addColorStop(0, "#686970");
    shoulder.addColorStop(0.44, "#323339");
    shoulder.addColorStop(1, "#1b1c21");
    ctx.fillStyle = shoulder;
    ctx.fill();
    ctx.restore();
    // Visible octagonal faces meet exactly at their shared vertices.
    const visible = panels
      .map((texture, i) => {
        const angle = i * step + spin;
        return { texture, angle, facing: Math.cos(angle - lightPitch) };
      })
      .filter((face) => face.facing > 0)
      .sort((a, b) => a.facing - b.facing);
    for (const face of visible)
      plate(ctx, project, face.angle, face.texture, step, face.facing);

    collar(1.89, 1.94, 0.99, 1.015, 0.42);
    collar(1.94, 1.97, 1.015, 1.039, 1.18);
    collar(1.97, 2.01, 1.039, 1.039, 0.78);
    collar(2.01, 2.035, 1.039, 1.016, 0.54);
    collar(2.035, 2.082, 1.016, 1.016, 0.3, 10);
    collar(2.082, 2.118, 1.016, 1.055, 1.2);
    collar(2.118, 2.455, 1.055, 1.055, 0.82);
    // Individually cut grooves cast a dark lip followed by a bright land.
    for (let i = 0; i < 12; i++) {
      const start = 2.13 + i * 0.0264;
      collar(start, start + 0.01, 1.057, 1.057, 0.32);
      collar(start + 0.01, start + 0.016, 1.057, 1.057, 1.18);
    }
    collar(2.455, 2.491, 1.055, 1.038, 1.16);
    collar(2.491, 2.523, 1.038, 1.0, 0.87);
    // A fixed witness line belongs to the collar, not to the rotating record.
    // It marks the read head as adjacent records pass above and below it.
    const marker = [
      project(1.965, 1.046, 0.125),
      project(2.36, 1.061, 0.125),
      project(2.36, 1.061, 0.157),
      project(1.965, 1.046, 0.157),
    ];
    path(ctx, marker);
    ctx.fillStyle = "#ff532e";
    ctx.fill();
    endFace(ctx, project, 2.523, 1.0, spin + Math.PI);
  };
}
