// A small neural network that learns a picture: give it a position, it says how much ink goes there.
// Used two ways: imported by the checks (node), and run as a worker by the page.
//
// Shape: position (x, y) -> learned features read off four grids, coarse to fine -> two hidden
// layers -> one number (ink). The grids are much coarser than the picture, so the network cannot
// just store it pixel by pixel. Everything in `w` (grids and layers) is trained, by Adam, against
// cross-entropy loss, and `w.length` is the parameter count the page shows.
//
// An earlier version fed fixed sine and cosine features to a plain network. It needed about
// twenty times the arithmetic for each guess and was still ragged after 3,000 steps.

function rng(seed) { // mulberry32: small, repeatable random numbers
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function gaussFrom(rand) { return () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()); }

// `aspect` is the picture's width divided by its height. `cells` is how many grid cells each level
// has from top to bottom; each grid point holds `F` numbers.
export function createNet({ seed = 1, aspect = 2, cells = [2.5, 5, 10, 20], F = 4, hidden = 24, lr = 0.01, batch = 512, spread = .6 } = {}) {
  const rand = rng(seed), gauss = gaussFrom(rand);
  const L = cells.length, nin = L * F, H = hidden;
  const levels = []; let o = 0;
  for (const res of cells) { const gx = Math.floor(aspect * res) + 2, gy = Math.floor(res) + 2; levels.push({ res, gx, gy, at: o }); o += gx * gy * F; }
  const grid = o, size = grid + H * nin + H + H * H + H + H + 1;
  const w = new Float32Array(size);
  for (let i = 0; i < grid; i++) w[i] = gauss() * spread;                         // grid features: random, so the first drawing is noise
  o = grid;
  for (let i = 0; i < H * nin; i++) w[o++] = gauss() * Math.sqrt(2 / nin);         // layer 1 weights
  o += H;                                                                          // biases stay 0
  for (let i = 0; i < H * H; i++) w[o++] = gauss() * Math.sqrt(2 / H);             // layer 2 weights
  o += H;
  for (let i = 0; i < H; i++) w[o++] = gauss() * Math.sqrt(1 / H);                 // output weights
  return {
    aspect, levels, F, hidden, nin, lr, batch, w, rand, step: 0,
    g: new Float32Array(size), m: new Float32Array(size), v: new Float32Array(size),
    f: new Float32Array(nin), h1: new Float32Array(H), h2: new Float32Array(H), d1: new Float32Array(H), d2: new Float32Array(H), df: new Float32Array(nin),
    corner: new Int32Array(L), tx: new Float32Array(L), ty: new Float32Array(L),
    oW1: grid, oB1: grid + H * nin, oW2: grid + H * nin + H, oB2: grid + H * nin + H + H * H, oW3: grid + H * nin + H + H * H + H, oB3: size - 1,
  };
}

export const paramCount = n => n.w.length;

// One position in, one raw score out. x runs 0..aspect, y runs 0..1.
function forward(n, x, y) {
  const { levels, F, hidden: H, nin, w, f, h1, h2 } = n;
  for (let l = 0; l < levels.length; l++) { // blend the four grid points around the position, at each level
    const { res, gx, gy, at } = levels[l];
    let fx = x * res, fy = y * res, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix < 0) ix = 0; else if (ix > gx - 2) ix = gx - 2;
    if (iy < 0) iy = 0; else if (iy > gy - 2) iy = gy - 2;
    const tx = fx - ix, ty = fy - iy, a = at + (iy * gx + ix) * F, b = a + gx * F;
    n.corner[l] = a; n.tx[l] = tx; n.ty[l] = ty;
    const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
    for (let k = 0; k < F; k++) f[l * F + k] = w[a + k] * w00 + w[a + F + k] * w10 + w[b + k] * w01 + w[b + F + k] * w11;
  }
  for (let j = 0, o = n.oW1; j < H; j++) { let s = w[n.oB1 + j]; for (let i = 0; i < nin; i++) s += w[o++] * f[i]; h1[j] = s > 0 ? s : 0; }
  for (let j = 0, o = n.oW2; j < H; j++) { let s = w[n.oB2 + j]; for (let i = 0; i < H; i++) s += w[o++] * h1[i]; h2[j] = s > 0 ? s : 0; }
  let z = w[n.oB3]; for (let i = 0; i < H; i++) z += w[n.oW3 + i] * h2[i];
  return z;
}
const sigmoid = z => 1 / (1 + Math.exp(-z));
const xent = (p, t) => -(t * Math.log(p + 1e-7) + (1 - t) * Math.log(1 - p + 1e-7));
// Pixels on the edge of a letter are part ink, part not, and even a perfect guess scores above zero on them.
// Taking that fixed amount off leaves a loss that reaches 0 when the drawing is exact. The training signal is the same.
const gap = (p, t) => xent(p, t) - xent(t, t);

// `target` is W*H ink values from 0 to 1. `hot`, if given, lists the pixels on or next to ink:
// half of each batch is drawn from them, because most of the picture is empty and teaches little.
export function trainStep(n, target, W, H, hot) {
  const { hidden: Hd, nin, w, g, m, v, f, h1, h2, d1, d2, df, levels, F, rand, batch } = n, aspect = n.aspect;
  g.fill(0);
  let total = 0;
  for (let b = 0; b < batch; b++) {
    let px, py;
    if (hot && hot.length && b < batch / 2) { const k = hot[(rand() * hot.length) | 0]; px = k % W; py = (k / W) | 0; }
    else { px = (rand() * W) | 0; py = (rand() * H) | 0; }
    const t = target[py * W + px];
    const p = sigmoid(forward(n, (px + .5) / W * aspect, (py + .5) / H));
    total += xent(p, t);
    const dz = (p - t) / batch;
    g[n.oB3] += dz;
    for (let i = 0; i < Hd; i++) { g[n.oW3 + i] += dz * h2[i]; d2[i] = h2[i] > 0 ? dz * w[n.oW3 + i] : 0; }
    d1.fill(0);
    for (let j = 0, o = n.oW2; j < Hd; j++) {
      const d = d2[j]; if (d === 0) { o += Hd; continue; }
      g[n.oB2 + j] += d;
      for (let i = 0; i < Hd; i++, o++) { g[o] += d * h1[i]; d1[i] += d * w[o]; }
    }
    df.fill(0);
    for (let j = 0, o = n.oW1; j < Hd; j++) {
      const d = h1[j] > 0 ? d1[j] : 0; if (d === 0) { o += nin; continue; }
      g[n.oB1 + j] += d;
      for (let i = 0; i < nin; i++, o++) { g[o] += d * f[i]; df[i] += d * w[o]; }
    }
    for (let l = 0; l < levels.length; l++) { // pass the blame back to the four grid points that were blended
      const a = n.corner[l], c = a + levels[l].gx * F, tx = n.tx[l], ty = n.ty[l];
      for (let k = 0; k < F; k++) {
        const d = df[l * F + k];
        g[a + k] += d * (1 - tx) * (1 - ty); g[a + F + k] += d * tx * (1 - ty); g[c + k] += d * (1 - tx) * ty; g[c + F + k] += d * tx * ty;
      }
    }
  }
  n.step++;
  const b1 = .9, b2 = .999, lr = n.lr * Math.sqrt(1 - b2 ** n.step) / (1 - b1 ** n.step) * (n.decay ? n.decay(n.step) : 1);
  for (let i = 0; i < w.length; i++) {
    m[i] = b1 * m[i] + (1 - b1) * g[i];
    v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i];
    w[i] -= lr * m[i] / (Math.sqrt(v[i]) + 1e-8);
  }
  return total / batch;
}

// The network's drawing at any size: one ink value (0 to 1) per pixel.
export function render(n, w, h, out = new Float32Array(w * h)) {
  const aspect = n.aspect;
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++) out[k++] = sigmoid(forward(n, (x + .5) / w * aspect, (y + .5) / h));
  return out;
}

// Loss over the whole picture, every pixel counted once: cross-entropy, less the part no drawing could remove.
export function evalLoss(n, target, W, H) {
  const aspect = n.aspect; let s = 0;
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) s += gap(sigmoid(forward(n, (x + .5) / W * aspect, (y + .5) / H)), target[k]);
  return s / (W * H);
}

// Pixels on or beside ink.
export function hotPixels(target, W, H) {
  const hot = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && target[yy * W + xx] > .1) { near = true; break; }
    }
    if (near) hot.push(y * W + x);
  }
  return Int32Array.from(hot);
}

// ---- worker: the page sends a picture of the name; this trains on it and posts drawings back ----
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let job = null, paused = false, timer = 0;

  // Post the loss over the whole picture, and the network's answer at each dot the page will draw.
  const draw = done => {
    const { net, target, W, H, cols, rows } = job;
    const base = render(net, W, H);
    let loss = 0; for (let i = 0; i < base.length; i++) loss += gap(base[i], target[i]);
    const ink = render(net, cols, rows);
    self.postMessage({ id: job.id, step: net.step, loss: loss / base.length, params: paramCount(net), ink, cols, rows, done }, [ink.buffer]);
  };

  // Training is paced by the clock, so it takes about `seconds` to watch on a fast machine (longer on a slow one).
  const tick = () => {
    timer = 0;
    if (!job || paused) return;
    const { net, target, W, H, hot, maxSteps } = job, now = performance.now(), until = now + 20;
    const goal = Math.min(maxSteps, Math.ceil((now - job.t0) / (job.seconds * 1000) * maxSteps));
    while (net.step < goal && performance.now() < until) trainStep(net, target, W, H, hot);
    const done = net.step >= maxSteps;
    if (done || performance.now() - job.drawn > job.every) { draw(done); job.drawn = performance.now(); }
    if (done) job = null; else timer = setTimeout(tick, 4);
  };

  self.onmessage = ({ data }) => {
    if (data.type === 'start') {
      const net = createNet({ seed: data.seed, aspect: data.W / data.H, ...data.net });
      const maxSteps = data.maxSteps;
      net.decay = s => .5 * (1 + Math.cos(Math.PI * Math.min(1, s / maxSteps))) * .97 + .03; // ease the learning rate down so the picture settles
      job = { id: data.id, net, target: data.target, W: data.W, H: data.H, hot: hotPixels(data.target, data.W, data.H), maxSteps, seconds: data.seconds, t0: performance.now(), cols: data.cols, rows: data.rows, every: data.every, drawn: 0 };
      draw(false); job.drawn = performance.now(); // the untrained network's first guess
    } else if (data.type === 'pause') paused = true;
    else if (data.type === 'resume') { if (paused && job) job.t0 = performance.now() - job.net.step / job.maxSteps * job.seconds * 1000; paused = false; } // don't rush to catch up
    if (!timer && job && !paused) timer = setTimeout(tick, 0);
  };
}
