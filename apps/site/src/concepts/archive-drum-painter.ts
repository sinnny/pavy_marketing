import type archive from "./linen-signals.json";

type RecordEntry = (typeof archive)[keyof typeof archive];
type Point = { x: number; y: number };
type Project = (x: number, angle: number) => Point;
export type DrumPose = { position: number; x: number; y: number; zoom: number };

const tau = Math.PI * 2;
const widthOfPrint = 1120;
const heightOfPrint = 184;
const halfSpan = 2.42;
const columns = 10;
const bends = 6;
const curlStart = -2.04;
const curlEnd = 2.65;
const sans =
  "'Apple SD Gothic Neo', 'Malgun Gothic', -apple-system, sans-serif";
const mono = "'SFMono-Regular', Menlo, Consolas, monospace";

function path(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
}

function drawQuote(ctx: CanvasRenderingContext2D, quote: string) {
  const words = quote.split(" ");
  const available = widthOfPrint * 0.83;
  let size = 75;
  ctx.font = `600 ${size}px ${sans}`;
  let lines = [quote];
  // The complete buyer wording stays intact as the surface turns. Long reviews
  // break at the most balanced space rather than shrinking into an inscription.
  if (ctx.measureText(quote).width > available) {
    let smallestDifference = Infinity;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      const difference = Math.abs(
        ctx.measureText(pair[0]).width - ctx.measureText(pair[1]).width,
      );
      if (difference < smallestDifference) {
        smallestDifference = difference;
        lines = pair;
      }
    }
  }
  size = Math.min(
    size,
    (available /
      Math.max(...lines.map((line) => ctx.measureText(line).width))) *
      size,
  );
  ctx.font = `600 ${size}px ${sans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#14141a";
  lines.forEach((line, index) => {
    const baseline =
      heightOfPrint * 0.5 + (index - (lines.length - 1) / 2) * size * 1.04;
    ctx.fillText(line, widthOfPrint / 2, baseline);
  });
}

function printRecord(entry?: RecordEntry) {
  const sheet = document.createElement("canvas");
  sheet.width = widthOfPrint;
  sheet.height = heightOfPrint;
  const ctx = sheet.getContext("2d");
  if (!ctx) return sheet;
  const satin = ctx.createLinearGradient(
    0,
    0,
    widthOfPrint,
    heightOfPrint * 0.75,
  );
  for (const [at, color] of [
    [0, "#838190"],
    [0.12, "#a5a2ad"],
    [0.35, "#d3d2d4"],
    [0.58, "#eeece7"],
    [0.72, "#e2e0df"],
    [0.91, "#abaaad"],
    [1, "#7d7c86"],
  ] as const)
    satin.addColorStop(at, color);
  ctx.fillStyle = satin;
  ctx.fillRect(0, 0, widthOfPrint, heightOfPrint);

  let seed = 497;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let y = 0; y < heightOfPrint; y += 0.55) {
    ctx.fillStyle = `rgba(7,8,18,${random() * 0.047})`;
    ctx.fillRect(0, y, widthOfPrint, 0.5);
    ctx.fillStyle = `rgba(255,255,250,${random() * 0.13})`;
    ctx.fillRect(random() * widthOfPrint, y, 5 + random() * 200, 0.55);
  }

  if (!entry) return sheet;
  ctx.fillStyle = "#43414a";
  ctx.font = `500 15px ${sans}`;
  ctx.fillText("구매 후기", 35, 28);
  ctx.textAlign = "right";
  ctx.font = `450 15px ${mono}`;
  ctx.fillText(`#${entry.reviewId}`, widthOfPrint - 35, 28);
  drawQuote(ctx, entry.quote);
  return sheet;
}

// Reflect a silk overhead strip and graphite flags as the rolled foil turns.
function reflectedLight(angle: number) {
  const a = Math.atan2(Math.sin(angle), Math.cos(angle));
  const lobe = (at: number, spread: number) =>
    Math.exp(-((a - at) ** 2) / spread);
  const luminance =
    0.18 +
    0.93 * lobe(0.08, 0.35) +
    0.61 * lobe(0.99, 0.024) +
    0.22 * lobe(1.46, 0.055) +
    0.47 * lobe(-1.1, 0.045);
  return luminance > 1
    ? `rgba(255,250,242,${(luminance - 1) * 0.5})`
    : `rgba(7,8,16,${1 - luminance})`;
}

function drawSheet(
  ctx: CanvasRenderingContext2D,
  project: Project,
  texture: HTMLCanvasElement,
  angle: number,
  halfStep: number,
  lightPitch: number,
) {
  const width = widthOfPrint / columns;
  const height = heightOfPrint / bends;
  const rows = Array.from({ length: bends + 1 }, (_, row) => {
    const a =
      Math.min(
        curlEnd,
        Math.max(
          curlStart,
          angle - lightPitch + halfStep * (1 - (2 * row) / bends),
        ),
      ) + lightPitch;
    return Array.from({ length: columns + 1 }, (_, col) =>
      project(halfSpan * ((col / columns) * 2 - 1), a),
    );
  });
  for (let j = 0; j < bends; j++) {
    const a = angle + halfStep * (1 - (2 * j + 1) / bends);
    if (
      a - lightPitch + halfStep / bends <= curlStart ||
      a - lightPitch - halfStep / bends >= curlEnd
    )
      continue;
    const facing = Math.cos(a - lightPitch);
    const top = rows[j],
      bottom = rows[j + 1];
    if (facing <= 0) {
      path(ctx, [...top, ...bottom.slice().reverse()]);
      const inside = ctx.createLinearGradient(
        top[columns].x,
        top[columns].y,
        bottom[columns].x,
        bottom[columns].y,
      );
      for (const t of [0, 1]) {
        const normal = a - lightPitch + ((1 - t * 2) * halfStep) / bends;
        const value = Math.round(16 + (1 + Math.cos(normal)) * 45);
        inside.addColorStop(t, `rgb(${value} ${value * 0.97} ${value + 13})`);
      }
      ctx.fillStyle = inside;
      ctx.fill();
      continue;
    }
    for (let i = 0; i < columns; i++) {
      const origin = top[i];
      ctx.save();
      ctx.transform(
        (top[i + 1].x - origin.x) / width,
        (top[i + 1].y - origin.y) / width,
        (bottom[i].x - origin.x) / height,
        (bottom[i].y - origin.y) / height,
        origin.x,
        origin.y,
      );
      // Adjacent affine patches overlap by one screen pixel at both phone and Retina scales.
      const padX = Math.min(
        5,
        width /
          Math.max(
            1,
            Math.hypot(top[i + 1].x - origin.x, top[i + 1].y - origin.y),
          ),
      );
      const padY = Math.min(
        5,
        height /
          Math.max(
            1,
            Math.hypot(bottom[i].x - origin.x, bottom[i].y - origin.y),
          ),
      );
      ctx.drawImage(
        texture,
        i * width,
        j * height,
        width + padX,
        height + padY,
        0,
        0,
        width + padX,
        height + padY,
      );
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.moveTo(rows[0][columns].x, rows[0][columns].y);
  for (const row of rows.slice(1)) ctx.lineTo(row[columns].x, row[columns].y);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = Math.cos(angle - lightPitch) > 0 ? "#d8d4dc" : "#827d90";
  ctx.stroke();
}

export function createDrumPainter(
  canvas: HTMLCanvasElement,
  records: RecordEntry[],
) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return null;
  const bare = printRecord();
  const prints = records.map((record) => printRecord(record));
  const strip = document.createElement("canvas");
  strip.width = widthOfPrint;
  strip.height = heightOfPrint;
  const stage = strip.getContext("2d");
  if (!stage) return null;
  const step = tau / records.length;

  return (pose: DrumPose) => {
    const { width, height } = canvas.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (
      canvas.width !== Math.round(width * density) ||
      canvas.height !== Math.round(height * density)
    ) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    }
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const p = Math.min(1, Math.max(0, pose.zoom));
    const travel = p * p * (3 - 2 * p);
    const overview = 1 - travel;
    const phone = width <= 500;
    const compact = Math.min(1, Math.max(0, (380 - width) / 60));
    const yaw =
      ((phone ? 0.43 : 0.51) + pose.x * 0.13) * overview + 0.015 * travel;
    const pitch = (0.17 + pose.y * 0.1) * overview;
    const roll = ((phone ? -0.57 : -0.3) + pose.x * 0.021) * overview;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const cr = Math.cos(roll),
      sr = Math.sin(roll);
    const distant = phone
      ? Math.min(width / (3.82 + compact * 0.44), height / 2.85)
      : Math.min(width / 5.62, height / 3.15);
    const scale = distant * overview + (width / (halfSpan * 1.86)) * travel;
    const centerX = width * (0.5 + (phone ? 0.092 : 0.024) * overview);
    const centerY = height * (0.5 + (0.02 + compact * 0.014) * overview);
    const project: Project = (x, a) => {
      const across = x / halfSpan;
      const tail = Math.max(0, -a - 0.8) ** 2 * overview;
      const back = Math.max(0, -Math.cos(a));
      const radius = 1 - 0.32 * back * overview;
      const y =
        radius * Math.sin(a) +
        overview * (0.27 * across * across) -
        0.12 * tail;
      const z =
        radius * Math.cos(a) + overview * 0.24 * across * across + 1.03 * tail;
      x -= 0.26 * tail;
      const u = cy * x - sy * z;
      const v = sy * sp * x - cp * y + cy * sp * z;
      return {
        x: centerX + scale * (cr * u - sr * v),
        y: centerY + scale * (sr * u + cr * v),
      };
    };

    const lightPitch = Math.atan2(sp, cy * cp);
    const spin = lightPitch - pose.position * step;
    const order = prints
      .map((sheet, index) => {
        const turn = index * step + spin - lightPitch;
        const angle = Math.atan2(Math.sin(turn), Math.cos(turn)) + lightPitch;
        return { sheet, angle, facing: Math.cos(angle - lightPitch) };
      })
      .sort((a, b) => a.facing - b.facing);
    for (const face of order) {
      if (
        face.angle + step / 2 < curlStart + lightPitch ||
        face.angle - step / 2 > curlEnd + lightPitch
      )
        continue;
      if (face.facing > -0.4) {
        stage.globalAlpha = 1;
        stage.drawImage(bare, 0, 0);
        stage.globalAlpha =
          Math.max(0, face.facing) ** 4 * Math.min(1, (1 - p) / 0.16);
        stage.drawImage(face.sheet, 0, 0);
        stage.globalAlpha = 1;
        const lighting = stage.createLinearGradient(0, 0, 0, heightOfPrint);
        for (let k = 0; k <= 16; k++) {
          lighting.addColorStop(
            k / 16,
            reflectedLight(face.angle - lightPitch + step * (0.5 - k / 16)),
          );
        }
        stage.fillStyle = lighting;
        stage.fillRect(0, 0, widthOfPrint, heightOfPrint);
        stage.fillStyle = "rgba(28,27,32,.41)";
        stage.fillRect(0, heightOfPrint - 1.5, widthOfPrint, 1.5);
      }
      drawSheet(ctx, project, strip, face.angle, step * 0.498, lightPitch);
    }
    // The active record meets a stationary orange index on the open edge.
    const index = project(halfSpan, lightPitch);
    const previous = project(halfSpan - 0.12, lightPitch);
    ctx.beginPath();
    ctx.moveTo(previous.x, previous.y);
    ctx.lineTo(index.x, index.y);
    ctx.lineWidth = Math.max(1.4, scale * 0.016);
    ctx.strokeStyle = "#ff7551";
    ctx.stroke();
  };
}
