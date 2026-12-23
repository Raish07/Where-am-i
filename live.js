// Live crossing engine for RailRadar responses. Pure functions, no DOM. Times are IST minutes since 1970.
const Live = {
  geo: new Map(), // station code -> [lat, lng], rough, from open DataMeet data
  loadGeo(txt) { for (const s of txt.split(';')) this.geo.set(s.slice(0, -6), [s.slice(-6, -3) / 10, s.slice(-3) / 10]) },
  // Does a train from A to B run against mine at station k? 1 yes, -1 no, 0 can't tell
  against(T, k, from, to) {
    const A = this.geo.get(from), B = this.geo.get(to), find = step => { let j = k; while (T.st[j + step] !== undefined && Math.abs(T.km[j] - T.km[k]) < 70) j += step; return j };
    const f = find(1), b = find(-1), P = j => T.lat[j] ? [T.lat[j], T.lng[j]] : this.geo.get(T.code[j]);
    const F = P(f), Q = P(b); if (!A || !B || !F || !Q || f === b) return 0;
    const d = (x, y) => Math.hypot(x[0] - y[0], (x[1] - y[1]) * .9), s = d(A, F) - d(A, Q), z = d(B, Q) - d(B, F), w = d(F, Q) * .35;
    return s < -w && z < -w ? 1 : s > w && z > w ? -1 : 0;
  },
  min: s => s ? Date.parse(s) / 60000 + 330 : null,
  // Live-tracking response -> a train tied to its last real report: { t, km, v, stand } in T.fix.
  // prev: the same train as last known, to work out speed from progress. hold: minutes a standing train is held for (until the next report).
  train(d, now, prev, hold = 1.5) {
    const m = Live.min, c = d.currentLocation || {}, num = v => typeof v === 'number' && isFinite(v) ? v : null;
    const T = { no: d.trainNumber, name: d.trainName, type: d.train?.type || '', date: d.startDate, delay: num(c.delayMinutes) ?? d.delayMinutes ?? 0, st: [], code: [], names: [], arr: [], dep: [], halt: [], km: [], lat: [], lng: [], pf: [], sa: [], sd: [], ea: [], ed: [], fix: null, live: d.isLive !== false, seen: null };
    T.max = Math.min(170, Math.max(110, (num(d.train?.maxSpeed) || 113) * 1.15));
    let last = -Infinity, km = 0; const seq = [], delay = d.delayMinutes || 0;
    for (const s of d.route || []) {
      const sa = m(s.scheduledArrival) ?? m(s.scheduledDeparture), sd = m(s.scheduledDeparture) ?? sa; if (sa === null) continue;
      const ea = m(s.actualArrival) ?? m(s.expectedArrival) ?? sa + (s.delayArrival ?? delay), ed = m(s.actualDeparture) ?? m(s.expectedDeparture) ?? sd + (s.delayDeparture ?? delay), k = T.st.length;
      km = Math.max(km, num(s.distance) ?? km + 1); seq.push(s.sequence);
      T.st.push(k); T.code.push(s.stationCode); T.names.push(s.stationName || s.stationCode); T.km.push(km); T.halt.push(!!s.isHalt || !k);
      T.sa.push(sa); T.sd.push(sd); T.ea.push(ea); T.ed.push(Math.max(ea, ed)); T.lat.push(s.lat ?? s.station?.lat ?? null); T.lng.push(s.lng ?? s.station?.lng ?? null); T.pf.push(s.platform || '');
    }
    if (!T.st.length) return T; T.halt[T.st.length - 1] = true;
    for (const k of T.st) { T.arr[k] = Math.max(last, T.ea[k]); T.dep[k] = last = Math.max(T.arr[k], T.ed[k]) }
    const i = c.stationCode ? T.code.indexOf(c.stationCode) >= 0 ? T.code.indexOf(c.stationCode) : seq.indexOf(c.sequence) : seq.indexOf(c.sequence);
    if (!T.live || i < 0) return T;
    const end = i === T.st.length - 1, at = c.status === 'at-station', next = T.km[i + 1] ?? T.km[i], od = num(c.distanceFromOriginKm), ld = num(c.distanceFromLastStationKm), pr = num(c.segmentProgress);
    // where: a station it is at, else distance along the line, checked against the stretch it is reported on
    let x = at ? T.km[i] : od !== null && od >= T.km[i] - 1 && od <= next + 1 ? od : ld !== null ? T.km[i] + ld : pr !== null ? T.km[i] + pr * (next - T.km[i]) : T.km[i];
    x = Math.min(next, Math.max(T.km[i], x));
    const rough = !at && od === null && ld === null && pr === null; // only "left this station" is known
    let t = m(d.lastUpdatedAt); t = t === null ? now : Math.min(now, t); if (rough) t = Math.min(t, Math.max(T.ed[i], t - 20));
    let v = num(c.speedKmh); const p = prev?.fix;
    if (v !== null && (v > T.max * 1.1 || !at && v < 1 && x <= T.km[i] + .05)) v = null; // not believable, or 0 only because it is unknown
    if (p && prev.date === T.date && !at && Math.abs(x - p.km) < .02 && (v === null || v > 10) && t > p.t && t - p.t < 10) t = p.t; // same spot while running: an old position sent again
    if (p && prev.date === T.date) {
      if (p.t > t + .02 && p.t <= now + .1) return Live.refix(T, p, hold); // an older report than the one we have
      const dt = t - p.t, w = dt > .3 ? (x - p.km) / dt * 60 : null; if (w > 5 && w <= T.max && (v === null || v < 5) && !at) v = w; else if (w !== null && dt > .7 && Math.abs(w) < 1 && v === null) v = 0;
    }
    if (i === 0 && at && t < T.sd[0]) return Object.assign(T, { seen: t }); // still waiting to start
    T.seen = t; return Live.refix(T, { t, km: x, k: i, v, at, stand: !end && (at ? !(v > 5) : v !== null && v < 3), end: end || /arriv|complet|terminat|ended/i.test(d.status || '') && i >= T.st.length - 2 }, hold);
  },
  // Rebuild every time ahead from one real position. Speeds always stay possible.
  refix(T, f, hold = 1.5) {
    const n = T.st.length, K = T.km; let k = f.k; if (k == null) { k = 0; while (k < n - 1 && K[k + 1] <= f.km) k++ }
    f = { ...f, k }; T.fix = f; const lim = (a, b) => (K[b] - K[a]) / T.max * 60;
    // what is behind us happened before the report
    let hi = f.t; for (let j = k; j >= 0; j--) { T.dep[j] = j === k && f.stand && f.km <= K[k] + .05 ? Infinity : Math.min(T.ed[j], hi); T.arr[j] = Math.min(T.ea[j], T.dep[j], hi); hi = T.arr[j] }
    if (k >= n - 1 || f.end) { T.arr[k] = Math.min(T.arr[k], f.t); T.dep[k] = T.arr[k]; for (let j = k + 1; j < n; j++) T.arr[j] = T.dep[j] = f.t; f.go = f.t; return T }
    // usual speed here: timetable between the stops either side, so rounding in small sections evens out
    let a = k, b = k + 1; while (a > 0 && !T.halt[a]) a--; while (b < n - 1 && !T.halt[b]) b++;
    const usual = Math.min(T.max, Math.max(25, (K[b] - K[a]) / Math.max(1, T.sa[b] - T.sd[a]) * 60)), atSt = f.km <= K[k] + .05;
    f.go = f.t; if (f.stand) { f.go = f.t + hold; if (atSt && T.halt[k]) f.go = Math.max(f.go, T.sd[k], T.arr[k] + Math.min(T.sd[k] - T.sa[k], 60)) }
    if (atSt) T.dep[k] = f.go;
    const left = K[k + 1] - f.km, v = f.v >= 8 && !f.stand ? Math.min(T.max, f.v) : null, near = v ? Math.min(left, 4) : 0; // trust the reported speed for the next few km
    let t = f.go + (v ? near / Math.max(15, v) : 0) * 60 + (left - near) / (v ? Math.max(25, (v + usual) / 2) : usual) * 60 + (f.stand && left > 1 ? .7 : 0);
    let off = t - T.ea[k + 1]; f.next = t; T.arr[k + 1] = t;
    for (let j = k + 1; j < n; j++) {
      if (j > k + 1) T.arr[j] = Math.max(T.dep[j - 1] + lim(j - 1, j), T.ea[j] + off);
      const dwell = T.halt[j] ? Math.min(Math.max(0, T.sd[j] - T.sa[j]), 60) : 0; T.dep[j] = T.halt[j] ? Math.max(T.arr[j] + dwell, T.sd[j]) : T.arr[j]; off = T.halt[j] ? T.dep[j] - T.ed[j] : off;
    }
    T.dep[n - 1] = T.arr[n - 1]; T.delay = Math.round(T.arr[k + 1] - T.sa[k + 1]); return T;
  },
  kmAt(T, t) { const q = Live.at(T, t); return q.f ? T.km[q.k] + q.f * (T.km[q.k + 1] - T.km[q.k]) : T.km[q.k] },
  // speed to show: the reported one while it is fresh, otherwise the one it is being moved at; null when unknown
  speed(T, t) {
    const f = T.fix, q = Live.at(T, t); if (!f || q.wait || q.end || q.halt || t < f.go) return 0;
    if (f.v >= 3 && t - f.t < 2 && q.k === f.k) return Math.min(T.max, f.v);
    return Math.min(T.max, Math.max(0, (Live.kmAt(T, t + .5) - Live.kmAt(T, t - .5)) * 60));
  },
  // A followed train's own report -> its path along my route
  path(T, X) {
    const sh = []; X.code.forEach((c, i) => { const j = T.code.indexOf(c); if (j >= 0) sh.push([X.km[i], T.km[j], i]) }); if (sh.length < 2) return null;
    const dir = Math.sign(sh.at(-1)[1] - sh[0][1]), ok = sh.filter((s, i) => !i || (s[1] - sh[i - 1][1]) * dir > 0); if (!dir || ok.length < 2) return null;
    const map = x => { let i = 0; while (i < ok.length - 2 && ok[i + 1][0] < x) i++; const [a, b] = [ok[i], ok[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1) };
    const lo = ok[0][0], hi = ok.at(-1)[0], pts = [], put = (t, x) => { if (x >= lo - .01 && x <= hi + .01 && isFinite(t)) pts.push([t, map(x)]) }, f = X.fix;
    for (const k of X.st) { put(X.arr[k], X.km[k]); put(X.dep[k], X.km[k]); if (f && f.k === k && !f.end) { put(f.t, f.km); put(f.go, f.km) } }
    pts.sort((p, q) => p[0] - q[0]); return pts.length > 1 ? { dir, pts } : null;
  },
  // Stations to ask about. A board forgets a train 15 min after it leaves, so each gap may be at most
  // (minutes until I reach the previous one) + 13: then every train I meet is still on both boards.
  probes(T, now, max = 4) {
    const L = T.st.length, out = [];
    let k = T.arr.findIndex(a => a > now); if (k < 0) return out;
    out.push(k);
    while (out.length < max && k < L - 1) {
      const lim = T.arr[k] + (T.arr[k] - now) + 13; let n = k + 1;
      while (n + 1 < L && T.arr[n + 1] <= lim) n++;
      // prefer a stop where trains start, end or branch off, if one is in the last third of the gap
      for (let j = n; j > k && T.arr[j] - T.arr[k] > (T.arr[n] - T.arr[k]) * .66; j--) if (T.halt[j]) { n = j; break }
      out.push(k = n);
    }
    return out;
  },
  // Station boards -> meetings with my train
  // fol: trains followed live, by number: their own reports replace the station times
  meets(T, probes, boards, now, fol = new Map()) {
    const seen = new Map(), out = [], runs = out.runs = [], last = T.km.at(-1), done = new Set();
    boards.forEach((b, i) => { for (const x of b?.trains || []) {
      const l = x.live || {}; if (x.train.number === T.no || l.type === 'cancelled') continue;
      let a = Live.min(l.expectedArrivalTime), p = Live.min(l.departedAt) ?? Live.min(l.expectedDepartureTime);
      a = a ?? p; p = p ?? a; if (a === null) continue;
      const id = x.train.number + '|' + (l.startDate || ''); let e = seen.get(id);
      if (!e) seen.set(id, e = { o: { no: x.train.number, name: x.train.name, type: x.train.type || '', from: x.train.source, to: x.train.destination }, p: [], sure: true, delay: 0, date: l.startDate });
      e.p.push({ a: Math.min(a, p), d: p, x: T.km[probes[i]], i }); e.delay = l.delayMinutes || 0; if (l.type === 'scheduled') e.sure = false;
    } });
    const end = T.arr[probes.at(-1)], mine = t => Live.kmAt(T, t);
    for (const e of seen.values()) {
      const X = fol.get(e.o.no), own = X && X.fix && Live.path(T, X);
      if (own) { if (done.has(e.o.no)) continue; done.add(e.o.no) }
      const p = e.p.sort((u, v) => u.a - v.a), n = p.length; let pts = [];
      let dir = Math.sign(p[n - 1].x - p[0].x);
      for (const q of p) pts.push([q.a, q.x], [Math.max(q.d, q.a), q.x]);
      if (own) { dir = own.dir; pts = own.pts; e.sure = true; e.delay = X.delay }
      else if (n < 2) { // on one board only: judge direction from where it starts and ends on my route
        const x = p[0].x, s = T.km[T.code.indexOf(e.o.from)], z = T.km[T.code.indexOf(e.o.to)], v = 45 / 60;
        if (s < x || z > x || !(s > x || z < x) && Live.against(T, probes[p[0].i], e.o.from, e.o.to) < 1) continue;
        dir = -1; e.sure = false;
        const up = Math.min(s ?? Infinity, x + 40), dn = Math.max(z ?? -Infinity, x - 40);
        pts.unshift([p[0].a - (up - x) / v, up]); pts.push([Math.max(p[0].d, p[0].a) + (x - dn) / v, dn]);
      } else if (!dir) continue;
      else if (dir < 0) { // run it on past the nearest board, up to 25 min, to catch meetings before my next station
        const v = (p[n - 1].x - p[0].x) / Math.max(1, p[n - 1].a - p[0].d); pts.push([p[n - 1].d + 25, p[n - 1].x + 25 * v]);
      }
      const pos = t => { let j = 0; while (j < pts.length - 2 && pts[j + 1][0] < t) j++; const [a, b] = [pts[j], pts[j + 1]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))) };
      // the whole run, stretched a little both ways at its own speed so the map can show it between and beyond boards
      const show = pts.slice(), f = pts[0], l = pts.at(-1), g = pts.find(q => q[1] !== f[1]), v = g ? (g[1] - f[1]) / Math.max(1, g[0] - pts.filter(q => q[1] === f[1]).at(-1)[0]) : 0;
      if (v) {
        const back = dir < 0 ? Math.min(45, (last - f[1]) / -v) : Math.min(45, f[1] / v); if (back > 0) show.unshift([f[0] - back, f[1] - back * v]);
        if (dir > 0) { const on = Math.min(30, (last - l[1]) / v); if (on > 0) show.push([l[0] + on, l[1] + on * v]) }
      }
      runs.push({ o: e.o, dir, sure: e.sure, delay: e.delay, date: e.date, own: !!own, X: own ? X : null, pts: show, a: show[0][0], z: show.at(-1)[0] });
      const from = Math.max(now, pts[0][0]), to = Math.min(end, pts.at(-1)[0]); let was = null;
      for (let t = from; t <= to + .01; t += .1) {
        const g = pos(t) - mine(t), s = Math.abs(g) < .02 ? 0 : Math.sign(g);
        if (was === null) { was = s; if (s === 0 && dir < 0) { add(t); break } continue }
        if (s !== was && s !== 0 && was !== 0 || s === 0 && dir < 0) { add(t, was); break }
        if (s) was = s;
      }
      function add(t, w) {
        const q = Live.at(T, t);
        out.push({ kind: dir < 0 ? 'cross' : w > 0 ? 'pass' : 'passed', o: e.o, t, k: q.k, at: q.f === 0 ? q.k : -1, own: !!own, sure: e.sure, delay: e.delay, alt: [], local: /pass|memu|demu|suburban|local|emu/i.test(e.o.type) });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  },
  // where a run is at time t, and when it passes a distance (null if it doesn't)
  pos(r, t) { const p = r.pts; let j = 0; while (j < p.length - 2 && p[j + 1][0] < t) j++; const a = p[j], b = p[j + 1] || a; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))) },
  when(r, x) { const p = r.pts; for (let j = 0; j < p.length - 1; j++) { const [a, u] = p[j], [b, w] = p[j + 1]; if (Math.min(u, w) <= x + .01 && Math.max(u, w) >= x - .01) return u === w ? [a, b] : [a + (b - a) * (x - u) / (w - u), a + (b - a) * (x - u) / (w - u)] } return null },
  at(T, t) {
    const n = T.st.length, F = T.fix;
    if (t < T.dep[0]) return { k: 0, f: 0, wait: true };
    if (t >= T.arr[n - 1]) return { k: n - 1, f: 0, end: true };
    let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; T.arr[m] <= t ? lo = m : hi = m - 1 }
    if (t <= T.dep[lo]) return { k: lo, f: 0, halt: true };
    let a = T.dep[lo], b = T.arr[lo + 1], u = 0, w = 1;
    if (F && F.k === lo) { const g = Math.min(.999, Math.max(0, (F.km - T.km[lo]) / (T.km[lo + 1] - T.km[lo] || 1))); if (t < F.t) { b = F.t; w = g } else if (t <= F.go) return { k: lo, f: g, stop: F.stand }; else { a = F.go; u = g } }
    return { k: lo, f: Math.min(.9999, u + (w - u) * Math.min(1, Math.max(0, (t - a) / (b - a || 1)))) };
  },
  // Phone position -> distance along the route, or null when off it
  gps(T, la, ln) {
    const c = Math.cos(la * Math.PI / 180) * 111.32; let best = null;
    for (let k = 0; k < T.st.length - 1; k++) {
      if (T.lat[k] == null || T.lat[k + 1] == null) continue;
      const ax = (T.lng[k] - ln) * c, ay = (T.lat[k] - la) * 111.32, bx = (T.lng[k + 1] - ln) * c, by = (T.lat[k + 1] - la) * 111.32, dx = bx - ax, dy = by - ay;
      const f = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + f * dx, ay + f * dy);
      if (!best || d < best.d) best = { d, k, f };
    }
    return !best || best.d > 3 ? null : { k: best.k, km: T.km[best.k] + best.f * (T.km[best.k + 1] - T.km[best.k]) };
  }
};
if (typeof module !== 'undefined') module.exports = Live;
