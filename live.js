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
  // Live-tracking response -> my train: names, codes, distance and best-known times at every station
  train(d, now) {
    const T = { no: d.trainNumber, name: d.trainName, type: d.train?.type || '', date: d.startDate, delay: d.delayMinutes || 0, k0: 0, st: [], code: [], names: [], arr: [], dep: [], halt: [], km: [], lat: [], lng: [], pf: [] };
    const cur = d.currentLocation?.sequence ?? 0, moving = d.currentLocation?.status !== 'at-station';
    let last = -Infinity;
    for (const s of d.route || []) {
      const m = Live.min, dl = d.delayMinutes || 0, past = s.sequence < cur;
      const sa = m(s.scheduledArrival) ?? m(s.scheduledDeparture), sd = m(s.scheduledDeparture) ?? sa;
      if (sa === null) continue;
      let a = m(s.actualArrival) ?? m(s.expectedArrival) ?? sa + (s.delayArrival ?? dl), p = m(s.actualDeparture) ?? m(s.expectedDeparture) ?? sd + (s.delayDeparture ?? dl);
      if (s.sequence > cur) { a = Math.max(a, now + .5); p = Math.max(p, a) } // not reached yet
      else if (s.sequence === cur && cur) { a = Math.min(a, now); p = moving ? Math.min(p, now) : Math.max(p, now + .5) }
      a = Math.max(a, last); p = Math.max(p, a); last = p;
      const k = T.st.length;
      T.st.push(k); T.code.push(s.stationCode); T.names.push(s.stationName || s.stationCode); T.arr.push(a); T.dep.push(p);
      T.halt.push(!!s.isHalt); T.km.push(s.distance ?? k); T.lat.push(s.lat ?? s.station?.lat ?? null); T.lng.push(s.lng ?? s.station?.lng ?? null); T.pf.push(s.platform || '');
    }
    return T;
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
  meets(T, probes, boards, now) {
    const seen = new Map(), out = [], runs = out.runs = [], last = T.km.at(-1);
    boards.forEach((b, i) => { for (const x of b?.trains || []) {
      const l = x.live || {}; if (x.train.number === T.no || l.type === 'cancelled') continue;
      let a = Live.min(l.expectedArrivalTime), p = Live.min(l.departedAt) ?? Live.min(l.expectedDepartureTime);
      a = a ?? p; p = p ?? a; if (a === null) continue;
      const id = x.train.number + '|' + (l.startDate || ''); let e = seen.get(id);
      if (!e) seen.set(id, e = { o: { no: x.train.number, name: x.train.name, type: x.train.type || '', from: x.train.source, to: x.train.destination }, p: [], sure: true, delay: 0 });
      e.p.push({ a: Math.min(a, p), d: p, x: T.km[probes[i]], i }); e.delay = l.delayMinutes || 0; if (l.type === 'scheduled') e.sure = false;
    } });
    const end = T.arr[probes.at(-1)], mine = t => { const q = Live.at(T, t); return q.end || q.f === 0 ? T.km[q.k] : T.km[q.k] + q.f * (T.km[q.k + 1] - T.km[q.k]) };
    for (const e of seen.values()) {
      const p = e.p.sort((u, v) => u.a - v.a), n = p.length, pts = [];
      let dir = Math.sign(p[n - 1].x - p[0].x);
      for (const q of p) pts.push([q.a, q.x], [Math.max(q.d, q.a), q.x]);
      if (n < 2) { // on one board only: judge direction from where it starts and ends on my route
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
      runs.push({ o: e.o, dir, sure: e.sure, delay: e.delay, pts: show, a: show[0][0], z: show.at(-1)[0] });
      const from = Math.max(now, pts[0][0]), to = Math.min(end, pts.at(-1)[0]); let was = null;
      for (let t = from; t <= to + .01; t += .1) {
        const g = pos(t) - mine(t), s = Math.abs(g) < .02 ? 0 : Math.sign(g);
        if (was === null) { was = s; if (s === 0 && dir < 0) { add(t); break } continue }
        if (s !== was && s !== 0 && was !== 0 || s === 0 && dir < 0) { add(t, was); break }
        if (s) was = s;
      }
      function add(t, w) {
        const q = Live.at(T, t);
        out.push({ kind: dir < 0 ? 'cross' : w > 0 ? 'pass' : 'passed', o: e.o, t, k: q.k, at: q.f === 0 ? q.k : -1, sure: e.sure, delay: e.delay, alt: [], local: /pass|memu|demu|suburban|local|emu/i.test(e.o.type) });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  },
  // where a run is at time t, and when it passes a distance (null if it doesn't)
  pos(r, t) { const p = r.pts; let j = 0; while (j < p.length - 2 && p[j + 1][0] < t) j++; const a = p[j], b = p[j + 1] || a; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))) },
  when(r, x) { const p = r.pts; for (let j = 0; j < p.length - 1; j++) { const [a, u] = p[j], [b, w] = p[j + 1]; if (Math.min(u, w) <= x + .01 && Math.max(u, w) >= x - .01) return u === w ? [a, b] : [a + (b - a) * (x - u) / (w - u), a + (b - a) * (x - u) / (w - u)] } return null },
  at(T, t) {
    const n = T.st.length;
    if (t < T.dep[0]) return { k: 0, f: 0, wait: true };
    if (t >= T.arr[n - 1]) return { k: n - 1, f: 0, end: true };
    let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; T.arr[m] <= t ? lo = m : hi = m - 1 }
    if (t <= T.dep[lo]) return { k: lo, f: 0, halt: true };
    return { k: lo, f: (t - T.dep[lo]) / (T.arr[lo + 1] - T.dep[lo] || 1) };
  },
  // Phone position -> minutes to shift my train's times, or null when off the route
  gps(T, la, ln, now) {
    const c = Math.cos(la * Math.PI / 180) * 111.32; let best = null;
    for (let k = 0; k < T.st.length - 1; k++) {
      if (T.lat[k] == null || T.lat[k + 1] == null) continue;
      const ax = (T.lng[k] - ln) * c, ay = (T.lat[k] - la) * 111.32, bx = (T.lng[k + 1] - ln) * c, by = (T.lat[k + 1] - la) * 111.32, dx = bx - ax, dy = by - ay;
      const f = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + f * dx, ay + f * dy);
      if (!best || d < best.d) best = { d, k, f };
    }
    if (!best || best.d > 3) return null;
    return now - (T.dep[best.k] + best.f * (T.arr[best.k + 1] - T.dep[best.k]));
  }
};
if (typeof module !== 'undefined') module.exports = Live;
