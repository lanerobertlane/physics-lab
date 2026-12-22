// A small 3D drawing kit for the canvas pictures (S3D). A tool makes a list of shapes and a camera, and the
// kit draws them on the tool's own canvas, so labels can go on top and Copy picture still works.
// It uses the graphics chip (WebGL). Where that isn't allowed, it draws the same shapes itself, less sharply.
// World axes: x to the right, y up, z towards you. Lengths are whatever the tool likes.
window.S3D = (() => {
  // ---------- Vectors, and 4 × 4 matrices stored a column at a time ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const unit = (a) => times(a, 1 / (len(a) || 1));
  const mix = (a, b, f) => add(a, times(sub(b, a), f));

  const basis = (x, y, z, o = [0, 0, 0]) => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]);
  const move = (x, y, z) => basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, z]);
  const scale = (x, y = x, z = x) => basis([x, 0, 0], [0, y, 0], [0, 0, z]);
  function turn(axis, a) {
    const c = Math.cos(a), s = Math.sin(a);
    if (axis === 'x') return basis([1, 0, 0], [0, c, s], [0, -s, c]);
    if (axis === 'y') return basis([c, 0, -s], [0, 1, 0], [s, 0, c]);
    return basis([c, s, 0], [-s, c, 0], [0, 0, 1]);
  }
  function mul(...ms) {
    return ms.reduce((a, b) => {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    });
  }
  const apply = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  // Puts a shape made along +y, 1 long and 1 across, between two points
  function between(a, b, r) {
    const d = sub(b, a), y = unit(d), side = unit(cross(Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], y));
    return basis(times(side, r), d, times(cross(side, y), r), a);
  }

  // ---------- Shapes: { pos, nor, idx, col? } ----------
  function mesh(pos, nor, idx, col) { return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx), col: col ? new Float32Array(col) : null }; }
  function merge(list) {   // list of [mesh, matrix]
    const pos = [], nor = [], idx = [];
    for (const [g, m] of list) {
      const at = pos.length / 3, n = m ? normalMatrix(m) : null;
      for (let i = 0; i < g.pos.length; i += 3) {
        const p = [g.pos[i], g.pos[i + 1], g.pos[i + 2]], v = [g.nor[i], g.nor[i + 1], g.nor[i + 2]];
        pos.push(...(m ? apply(m, p) : p)); nor.push(...(m ? unit(apply3(n, v)) : v));
      }
      for (const k of g.idx) idx.push(k + at);
    }
    return mesh(pos, nor, idx);
  }
  // How directions turn under a matrix (handles stretching)
  function normalMatrix(m) {
    const x = [m[0], m[1], m[2]], y = [m[4], m[5], m[6]], z = [m[8], m[9], m[10]];
    return [...cross(y, z), ...cross(z, x), ...cross(x, y)];
  }
  const apply3 = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];

  // A block with slightly rounded edges, centred on 0
  function block(w, h, d, r = 0.08) {
    const half = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [];
    r = Math.min(r, ...half);
    const steps = (k) => [-half[k], -half[k] + r * 0.3, -half[k] + r, half[k] - r, half[k] - r * 0.3, half[k]];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, us = steps(u), vs = steps(v), at = pos.length / 3;
      for (const a of us) for (const b of vs) {
        const p = []; p[ax] = sg * half[ax]; p[u] = a; p[v] = b;
        const core = p.map((x, k) => Math.max(-half[k] + r, Math.min(half[k] - r, x))), n = unit(sub(p, core));
        pos.push(...add(core, times(n, r))); nor.push(...n);
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const q = at + i * 6 + j;
        if (sg > 0) idx.push(q, q + 6, q + 7, q, q + 7, q + 1); else idx.push(q, q + 7, q + 6, q, q + 1, q + 7);
      }
    }
    return mesh(pos, nor, idx);
  }
  // Round shapes along +y from 0 to 1. r1 is the radius at the far end (0 makes a cone).
  function round(n = 20, r1 = 1) {
    const pos = [], nor = [], idx = [], slope = 1 - r1;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = unit([c, slope, s]);
      pos.push(c, 0, s, c * r1, 1, s * r1); nor.push(...q, ...q);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    for (const [y, r, ny] of [[0, 1, -1], [1, r1, 1]]) {
      if (!r) continue;
      const at = pos.length / 3;
      pos.push(0, y, 0); nor.push(0, ny, 0);
      for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(0, ny, 0); if (i < n) idx.push(at, at + 1 + i, at + 2 + i); }
    }
    return mesh(pos, nor, idx);
  }
  function ball(n = 12) {
    const pos = [], idx = [], m = Math.max(4, Math.round(n / 2));
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const b = (j / m) * Math.PI, a = (i / n) * 2 * Math.PI;
      pos.push(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
      if (i < n && j < m) { const q = j * (n + 1) + i; idx.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
    }
    return mesh(pos, pos, idx);
  }
  // Part of a ring, like one half of a split-ring commutator: along z from 0 to 1
  function arc(rIn, rOut, a0, a1, n = 24) {
    const pos = [], nor = [], idx = [];
    const strip = (f, normal) => {   // f(a) gives the two edge points
      const at = pos.length / 3;
      for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, [p, q] = f(a), v = normal(a); pos.push(...p, ...q); nor.push(...v, ...v); if (i < n) { const k = at + i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    };
    const P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
    strip((a) => [P(rOut, a, 0), P(rOut, a, 1)], (a) => P(1, a, 0));
    strip((a) => [P(rIn, a, 0), P(rIn, a, 1)], (a) => P(-1, a, 0));
    strip((a) => [P(rIn, a, 1), P(rOut, a, 1)], () => [0, 0, 1]);
    strip((a) => [P(rIn, a, 0), P(rOut, a, 0)], () => [0, 0, -1]);
    for (const [a, s] of [[a0, -1], [a1, 1]]) {
      const at = pos.length / 3, v = [-Math.sin(a) * s, Math.cos(a) * s, 0];
      pos.push(...P(rIn, a, 0), ...P(rOut, a, 0), ...P(rIn, a, 1), ...P(rOut, a, 1)); nor.push(...v, ...v, ...v, ...v);
      idx.push(at, at + 1, at + 3, at, at + 3, at + 2);
    }
    return mesh(pos, nor, idx);
  }
  // A flat rectangle in the x–z plane, facing up
  const sheet = (w, d) => mesh([-w / 2, 0, -d / 2, w / 2, 0, -d / 2, w / 2, 0, d / 2, -w / 2, 0, d / 2], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 2, 1, 0, 3, 2]);
  // A wire: a tube through a list of points
  function tube(pts, r, sides = 8, closed = false) {
    const n = pts.length, pos = [], nor = [], idx = [];
    const dir = (i) => unit(sub(pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)]));
    let d = dir(0), u = unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
    const rings = closed ? n + 1 : n;
    for (let i = 0; i < rings; i++) {
      d = dir(i % n);
      u = unit(sub(u, times(d, dot(u, d))));
      const v = cross(d, u), p = pts[i % n];
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * 2 * Math.PI, q = add(times(u, Math.cos(a)), times(v, Math.sin(a)));
        pos.push(p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r); nor.push(...q);
        if (i < rings - 1 && k < sides) { const g = i * (sides + 1) + k; idx.push(g, g + 1, g + sides + 2, g, g + sides + 2, g + sides + 1); }
      }
    }
    return mesh(pos, nor, idx);
  }

  // ---------- Paths ----------
  // Rounds off the corners of a path, so a wire bends rather than folds
  function bend(pts, r = 0.25, n = 6) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1], r1 = Math.min(r, len(sub(a, b)) / 2), r2 = Math.min(r, len(sub(c, b)) / 2);
      const p = add(b, times(unit(sub(a, b)), r1)), q = add(b, times(unit(sub(c, b)), r2));
      for (let k = 0; k <= n; k++) { const f = k / n; out.push(mix(mix(p, b, f), mix(b, q, f), f)); }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  // Points spaced evenly along a path, starting `offset` along it (for dots of current)
  function along(pts, gap, offset, closed = false) {
    const all = closed ? [...pts, pts[0]] : pts, out = [];
    let total = 0; const at = [0];
    for (let i = 1; i < all.length; i++) at.push(total += len(sub(all[i], all[i - 1])));
    const step = closed ? total / Math.max(1, Math.round(total / gap)) : gap;
    for (let s = ((offset % step) + step) % step, i = 1; s < total; s += step) {
      while (i < all.length - 1 && at[i] < s) i++;
      out.push(mix(all[i - 1], all[i], (s - at[i - 1]) / (at[i] - at[i - 1] || 1)));
    }
    return out;
  }

  // ---------- Camera ----------
  // yaw: how far round to the right you stand; pitch: how far above. half: half the width and height of what
  // must fit in the box `rect` (x, y, w, h on the canvas); at: the point it looks at.
  function camera({ yaw = 0, pitch = 0, at = [0, 0, 0], half = [4, 3], rect, lens = 0.5 }) {
    const f = 1 / Math.tan(lens / 2), ratio = rect.w / rect.h, dist = Math.max(half[1] * f, (half[0] * f) / ratio);
    const back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = cross(back, right), eye = add(at, times(back, dist));
    const view = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, eye), -dot(up, eye), -dot(back, eye), 1]);
    const near = dist * 0.2, far = dist * 3;
    const lensM = new Float32Array([f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    const all = mul(lensM, view);
    return {
      rect, view, all, eye, right, up, back, dist,
      // Where a point appears on the canvas, and how many px one unit is there
      see(p) {
        const w = all[3] * p[0] + all[7] * p[1] + all[11] * p[2] + all[15], q = apply(all, p);
        return { x: rect.x + ((q[0] / w + 1) / 2) * rect.w, y: rect.y + ((1 - q[1] / w) / 2) * rect.h, w, px: ((f / w) * rect.h) / 2 };
      },
      // The point on a plane (through o, facing n) under a point on the canvas
      onPlane(x, y, o, n) {
        const a = (((x - rect.x) / rect.w) * 2 - 1) * (ratio / f), b = (1 - ((y - rect.y) / rect.h) * 2) / f;
        const d = sub(add(times(right, a), times(up, b)), back), k = dot(n, d);
        if (Math.abs(k) < 1e-4) return null;
        const t = dot(n, sub(o, eye)) / k;
        return t > 0 ? add(eye, times(d, t)) : null;
      },
    };
  }

  // ---------- Drawing ----------
  const colourCache = {};
  function rgb(c) {
    if (typeof c !== 'string') return c;
    if (!colourCache[c]) { const h = c.replace('#', ''); colourCache[c] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); }
    return colourCache[c];
  }
  const VS = `attribute vec3 p; attribute vec3 n; attribute vec3 k; uniform mat4 all; uniform mat4 m; uniform mat3 nm;
    varying vec3 N; varying vec3 K; void main() { N = nm * n; K = k; gl_Position = all * (m * vec4(p, 1.0)); }`;
  const FS = `precision mediump float; varying vec3 N; varying vec3 K; uniform vec4 col; uniform float shine; uniform float flatly;
    void main() { vec3 n = normalize(N); if (n.z < 0.0) n = -n;
      float d = max(dot(n, vec3(-0.41, 0.62, 0.67)), 0.0), s = pow(max(dot(n, vec3(-0.22, 0.34, 0.91)), 0.0), 40.0) * shine;
      vec3 c = col.rgb * K; c = mix(c * (0.5 + 0.1 * n.y + 0.52 * d) + s, c, flatly);
      gl_FragColor = vec4(min(c, 1.0) * col.a, col.a); }`;

  function renderer() {
    const cv = document.createElement('canvas');
    let gl = null, prog, at, un, buffers = new Map(), size = { w: 1, h: 1, dpr: 1 };
    const kept = {};
    function start() {
      gl = /[?&]flat3d/.test(location.search) ? null : cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
      if (!gl) return;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
      gl.useProgram(prog);
      at = Object.fromEntries(['p', 'n', 'k'].map((k) => [k, gl.getAttribLocation(prog, k)]));
      un = Object.fromEntries(['all', 'm', 'nm', 'col', 'shine', 'flatly'].map((k) => [k, gl.getUniformLocation(prog, k)]));
      gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      buffers = new Map();
    }
    start();
    let soft = null;
    if (!gl) soft = softRenderer();
    // An iPad can take the graphics chip away while the page is in the background
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; soft = soft || softRenderer(); });
    cv.addEventListener('webglcontextrestored', () => { start(); if (gl) soft = null; });

    function load(g) {
      let b = buffers.get(g);
      if (b) return b;
      const make = (type, data) => { const x = gl.createBuffer(); gl.bindBuffer(type, x); gl.bufferData(type, data, gl.STATIC_DRAW); return x; };
      b = { pos: make(gl.ARRAY_BUFFER, g.pos), nor: make(gl.ARRAY_BUFFER, g.nor), col: g.col && make(gl.ARRAY_BUFFER, g.col), idx: make(gl.ELEMENT_ARRAY_BUFFER, g.idx) };
      buffers.set(g, b);
      return b;
    }
    function free(g) {
      const b = g && gl && buffers.get(g);
      if (b) { [b.pos, b.nor, b.col, b.idx].forEach((x) => x && gl.deleteBuffer(x)); buffers.delete(g); }
    }
    return {
      get soft() { return Boolean(soft); },
      // Keeps a made-to-measure shape until `sig` changes, then makes it again
      keep(name, sig, build) {
        const k = kept[name];
        if (k && k.sig === sig) return k.g;
        if (k) free(k.g);
        kept[name] = { sig, g: build() };
        return kept[name].g;
      },
      begin(w, h, dpr) {
        size = { w, h, dpr };
        if (soft) { soft.begin(w, h); return; }
        const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
        if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
        gl.viewport(0, 0, pw, ph); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      },
      // shapes: { g: mesh, m: matrix, col, a: how solid (1), shine, flat: no shading }
      draw(cam, shapes) {
        const list = [...shapes.filter((s) => !(s.a < 1)), ...shapes.filter((s) => s.a < 1)];
        if (soft) { soft.draw(cam, list); return; }
        const { rect } = cam, k = size.dpr;
        gl.viewport(rect.x * k, (size.h - rect.y - rect.h) * k, rect.w * k, rect.h * k);
        gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(un.all, false, cam.all);
        const V = [cam.view[0], cam.view[1], cam.view[2], cam.view[4], cam.view[5], cam.view[6], cam.view[8], cam.view[9], cam.view[10]];
        let lastG = null;
        for (const s of list) {
          const m = s.m || ID, b = load(s.g), nm = normalMatrix(m), c = rgb(s.col || '#ffffff'), a = s.a == null ? 1 : s.a;
          if (s.g !== lastG) {
            for (const [name, buf] of [['p', b.pos], ['n', b.nor]]) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(at[name]); gl.vertexAttribPointer(at[name], 3, gl.FLOAT, false, 0, 0); }
            if (b.col) { gl.bindBuffer(gl.ARRAY_BUFFER, b.col); gl.enableVertexAttribArray(at.k); gl.vertexAttribPointer(at.k, 3, gl.FLOAT, false, 0, 0); } else { gl.disableVertexAttribArray(at.k); gl.vertexAttrib3f(at.k, 1, 1, 1); }
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
            lastG = s.g;
          }
          const n = [0, 3, 6].flatMap((i) => apply3(V, nm.slice(i, i + 3)));
          gl.uniformMatrix4fv(un.m, false, m); gl.uniformMatrix3fv(un.nm, false, n);
          gl.uniform4f(un.col, c[0], c[1], c[2], a); gl.uniform1f(un.shine, s.shine || 0); gl.uniform1f(un.flatly, s.flat ? 1 : 0);
          if (a < 1) { gl.enable(gl.BLEND); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
          gl.drawElements(gl.TRIANGLES, s.g.idx.length, gl.UNSIGNED_SHORT, 0);
        }
      },
      // Puts the finished picture on the tool's canvas (drawn in CSS px)
      show(ctx) { ctx.drawImage(soft ? soft.show() : cv, 0, 0, size.w, size.h); },
    };
  }

  // The same shapes without the graphics chip: each triangle is filled a dot at a time, nearest on top
  function softRenderer() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    let w = 1, h = 1, k = 1, img, z;
    return {
      begin(cw, ch) {
        k = Math.min(1.5, 1100 / cw); w = Math.round(cw * k); h = Math.round(ch * k);
        if (cv.width !== w || cv.height !== h || !img) { cv.width = w; cv.height = h; img = c.createImageData(w, h); z = new Float32Array(w * h); }
        img.data.fill(0);
      },
      draw(cam, list) {
        z.fill(0);
        const d = img.data, V = cam.view;
        for (const s of list) {
          const m = s.m || ID, nm = normalMatrix(m), col = rgb(s.col || '#ffffff'), a = s.a == null ? 1 : s.a, g = s.g, n = g.pos.length / 3;
          const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), C = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            const p = cam.see(apply(m, [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]));
            X[i] = p.x * k; Y[i] = p.y * k; Z[i] = 1 / p.w;
            const q = apply3(nm, [g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]]);
            let v = unit([V[0] * q[0] + V[4] * q[1] + V[8] * q[2], V[1] * q[0] + V[5] * q[1] + V[9] * q[2], V[2] * q[0] + V[6] * q[1] + V[10] * q[2]]);
            if (v[2] < 0) v = times(v, -1);
            const l = s.flat ? 1 : 0.5 + 0.1 * v[1] + 0.52 * Math.max(0, -0.41 * v[0] + 0.62 * v[1] + 0.67 * v[2]);
            for (let e = 0; e < 3; e++) C[i * 3 + e] = Math.min(1, col[e] * (g.col ? g.col[i * 3 + e] : 1) * l) * 255;
          }
          for (let t = 0; t < g.idx.length; t += 3) {
            const A = g.idx[t], B = g.idx[t + 1], D = g.idx[t + 2];
            const area = (X[B] - X[A]) * (Y[D] - Y[A]) - (X[D] - X[A]) * (Y[B] - Y[A]);
            if (Math.abs(area) < 1e-6) continue;
            const x0 = Math.max(0, Math.floor(Math.min(X[A], X[B], X[D]))), x1 = Math.min(w - 1, Math.ceil(Math.max(X[A], X[B], X[D])));
            const y0 = Math.max(0, Math.floor(Math.min(Y[A], Y[B], Y[D]))), y1 = Math.min(h - 1, Math.ceil(Math.max(Y[A], Y[B], Y[D])));
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
              const u = ((X[D] - X[B]) * (y - Y[B]) - (Y[D] - Y[B]) * (x - X[B])) / area, v = ((X[A] - X[D]) * (y - Y[D]) - (Y[A] - Y[D]) * (x - X[D])) / area, o = 1 - u - v;
              if (u < -0.001 || v < -0.001 || o < -0.001) continue;
              const q = y * w + x, zz = Z[A] * u + Z[B] * v + Z[D] * o;
              if (zz < z[q]) continue;
              const i = q * 4, under = a < 1 ? (d[i + 3] / 255) * (1 - a) : 0, sum = a + under;
              if (a >= 1) z[q] = zz;
              for (let e = 0; e < 3; e++) d[i + e] = ((C[A * 3 + e] * u + C[B * 3 + e] * v + C[D * 3 + e] * o) * a + d[i + e] * under) / sum;
              d[i + 3] = sum * 255;
            }
          }
        }
      },
      show() { c.putImageData(img, 0, 0); return cv; },
    };
  }

  const ID = move(0, 0, 0);
  const CYL = round(20), CONE = round(20, 0), BALL = ball(12);
  // A straight arrow from a to b
  function arrow(a, b, r, col, more = {}) {
    const l = len(sub(b, a)), head = Math.min(l * 0.55, r * 5.5), neck = mix(a, b, 1 - head / l);
    return [{ g: CYL, m: between(a, neck, r), col, ...more }, { g: CONE, m: between(neck, b, r * 2.5), col, ...more }];
  }
  const rod = (a, b, r, col, more = {}) => ({ g: CYL, m: between(a, b, r), col, ...more });
  const dotAt = (p, r, col, more = {}) => ({ g: BALL, m: basis([r, 0, 0], [0, r, 0], [0, 0, r], p), col, ...more });

  return { add, sub, times, dot, cross, len, unit, mix, basis, move, scale, turn, mul, apply, between, mesh, merge, block, round, ball, arc, sheet, tube, bend, along, camera, renderer, arrow, rod, dotAt, CYL, CONE, BALL };
})();
