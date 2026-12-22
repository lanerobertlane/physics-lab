// A left hand held for Fleming's left-hand rule, as a 3D shape for scene3d.js.
// First finger along +x (field), second finger along +z (current), thumb along +y (force), with the other
// two fingers curled up. It's made from rounded shapes blended together, then covered in triangles.
// Turning the whole hand never makes it a right hand, so it always gives the correct direction.
window.HAND3D = (() => {
  const { sub, dot, len, unit, add, times } = S3D;
  // The bones of each finger: points, then how thick the finger is at each one. `join` is how many of its
  // bones blend into the palm (a curled fingertip rests on the palm rather than melting into it).
  const FINGERS = [
    { join: 2, p: [[-0.34, 0.14, 0.09], [-0.15, 0.48, 0.13], [-0.1, 0.84, 0.11], [-0.11, 1.12, 0.08]], r: [0.185, 0.155, 0.137, 0.112] },            // thumb
    { join: 1, p: [[0.4, 0.33, 0], [0.92, 0.345, 0.03], [1.24, 0.345, 0.02], [1.5, 0.335, 0]], r: [0.132, 0.122, 0.112, 0.096] },                   // first
    { join: 2, p: [[0.4, 0.11, 0], [0.53, 0.11, 0.13], [0.565, 0.11, 0.64], [0.55, 0.11, 0.97], [0.53, 0.11, 1.24]], r: [0.134, 0.13, 0.122, 0.112, 0.096] },   // second
    { join: 2, p: [[0.4, -0.115, 0], [0.55, -0.115, 0.1], [0.58, -0.115, 0.5], [0.27, -0.11, 0.55], [0.15, -0.105, 0.33]], r: [0.118, 0.115, 0.107, 0.1, 0.088] },
    { join: 2, p: [[0.36, -0.32, 0], [0.48, -0.325, 0.09], [0.49, -0.33, 0.4], [0.23, -0.315, 0.45], [0.14, -0.3, 0.27]], r: [0.1, 0.098, 0.09, 0.084, 0.074] },
  ];
  const NAILS = [[[-0.2, 1.06, 0.03], [-0.8, 0.1, -0.55]], [[1.44, 0.34, -0.085], [0.1, 0, -1]], [[0.625, 0.11, 1.18], [1, 0, 0.1]]];

  // Distance from a point to each kind of shape (negative inside)
  function bone(p, a, b, ra, rb) {
    const pa = sub(p, a), ba = sub(b, a), f = Math.max(0, Math.min(1, dot(pa, ba) / dot(ba, ba)));
    return Math.hypot(pa[0] - ba[0] * f, pa[1] - ba[1] * f, pa[2] - ba[2] * f) - (ra + (rb - ra) * f);
  }
  const egg = (p, c, r) => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], k = len(q); return (k - 1) * Math.min(...r); };
  function slab(p, half, r) {
    const q = [Math.abs(p[0]) - half[0], Math.abs(p[1]) - half[1], Math.abs(p[2]) - half[2]];
    return len(q.map((x) => Math.max(x, 0))) + Math.min(Math.max(...q), 0) - r;
  }
  const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
  function distance(p) {
    let palm = slab(sub(p, [0.02, 0, 0]), [0.33, 0.33, 0.03], 0.125);
    palm = blend(palm, egg(p, [-0.2, 0.16, 0.12], [0.27, 0.25, 0.15]), 0.14);    // the thumb's muscle
    palm = blend(palm, egg(p, [-0.2, -0.24, 0.07], [0.28, 0.2, 0.15]), 0.14);    // the heel of the hand
    const flat = [p[0], p[1], p[2] / 0.74];
    palm = blend(palm, bone(flat, [-0.4, -0.02, 0], [-1.35, -0.05, -0.02], 0.29, 0.27) * 0.8, 0.2);   // wrist
    let all = palm;
    for (const f of FINGERS) {
      let near = 9, far = 9;
      for (let i = 1; i < f.p.length; i++) {
        const d = bone(p, f.p[i - 1], f.p[i], f.r[i - 1], f.r[i]);
        if (i <= f.join) near = Math.min(near, d); else far = Math.min(far, d);
      }
      all = Math.min(all, blend(blend(palm, near, 0.12), far, 0.03));
    }
    return all;
  }

  // Cover the surface: one corner in every small cube the surface passes through, joined to its neighbours
  function build() {
    const lo = [-1.4, -0.56, -0.36], hi = [1.68, 1.3, 1.42], h = 0.047;
    const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k);
    const d = new Float32Array(n[0] * n[1] * n[2]);
    // Look at one point in each group of 4 × 4 × 4 first: most are too far from the hand to matter
    const G = 4;
    for (let k = 0; k < n[2]; k += G) for (let j = 0; j < n[1]; j += G) for (let i = 0; i < n[0]; i += G) {
      const mid = distance([lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h]), away = Math.abs(mid) > 3.6 * h * 1.6;
      for (let c = k; c < Math.min(k + G, n[2]); c++) for (let b = j; b < Math.min(j + G, n[1]); b++) for (let a = i; a < Math.min(i + G, n[0]); a++) d[at(a, b, c)] = away ? mid : distance([lo[0] + a * h, lo[1] + b * h, lo[2] + c * h]);
    }
    const corner = new Int32Array(d.length).fill(-1), pos = [], nor = [], col = [], idx = [];
    const slope = (p) => { const e = 0.012; return unit([0, 1, 2].map((k) => { const a = p.slice(), b = p.slice(); a[k] += e; b[k] -= e; return distance(a) - distance(b); })); };
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
      let sum = [0, 0, 0], c = 0;
      const v = (a, b, e) => d[at(i + a, j + b, k + e)];
      const edge = (a, b) => { const p = v(...a), q = v(...b); if ((p < 0) === (q < 0)) return; const f = p / (p - q); sum = add(sum, [0, 1, 2].map((x) => a[x] + (b[x] - a[x]) * f)); c++; };
      for (const [a, b] of EDGES) edge(a, b);
      if (!c) continue;
      let p = [lo[0] + (i + sum[0] / c) * h, lo[1] + (j + sum[1] / c) * h, lo[2] + (k + sum[2] / c) * h];
      let g = slope(p);
      p = sub(p, times(g, distance(p))); g = slope(p);   // settle it onto the surface
      corner[at(i, j, k)] = pos.length / 3;
      pos.push(...p); nor.push(...g);
      // A little darker in the creases, and paler nails
      let shade = 1;
      for (const s of [0.07, 0.16, 0.3]) shade -= 0.36 * Math.max(0, 1 - distance(add(p, times(g, s))) / s);
      shade = Math.max(0.45, shade);
      const nail = NAILS.some(([q, face]) => len(sub(p, q)) < 0.1 && dot(g, unit(face)) > 0.6);
      col.push(...(nail ? [1.1 * shade, 1.2 * shade, 1.36 * shade] : [shade, shade * (0.9 + 0.1 * shade), shade * (0.84 + 0.16 * shade)]));
    }
    for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
      const here = d[at(i, j, k)] < 0;
      for (const [o, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) {
        if (here === (d[at(i + o[0], j + o[1], k + o[2])] < 0)) continue;
        const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => corner[at(i - u[0] * a - v[0] * b, j - u[1] * a - v[1] * b, k - u[2] * a - v[2] * b)]);
        if (q.some((x) => x < 0)) continue;
        idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    }
    return S3D.mesh(pos, nor, idx, col);
  }
  const EDGES = [];
  for (const a of [0, 1]) for (const b of [0, 1]) EDGES.push([[0, a, b], [1, a, b]], [[a, 0, b], [a, 1, b]], [[a, b, 0], [a, b, 1]]);

  // The hand and its sleeve. `more` is the matrix that turns it to face the right way.
  let hand = null, sleeve = null;
  function shapes(m, look = {}) {
    if (!hand) {
      hand = build();
      const ring = S3D.mul(S3D.move(-1.12, -0.045, -0.01), S3D.turn('z', Math.PI / 2), S3D.scale(0.37, 0.75, 0.31));
      sleeve = S3D.merge([[S3D.round(32, 1.04), ring]]);
    }
    return [{ g: hand, m, col: '#edbb93', shine: 0.07, ...look }, { g: sleeve, m, col: '#3f6fb5', ...look }];
  }
  const TIPS = { first: FINGERS[1].p[3], second: FINGERS[2].p[4], thumb: FINGERS[0].p[3] };
  return { shapes, TIPS };
})();
