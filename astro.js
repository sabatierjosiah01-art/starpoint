// Astronomy helpers: time, precession, planets, Sun, Moon, rise/set.
// Accuracy is a few arcminutes for planets and ~0.3° for the Moon:
// plenty for pointing a phone at the sky.
(function (root) {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const n360 = a => ((a % 360) + 360) % 360;
  const jdOf = ms => ms / 86400000 + 2440587.5;
  const cenOf = jd => (jd - 2451545) / 36525;

  function gmst(jd) {
    const d = jd - 2451545, T = d / 36525;
    return n360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - T * T * T / 38710000);
  }

  // Precession J2000 -> equator of date (Meeus ch. 21), as a 3x3 matrix
  function precMatrix(T) {
    const as = x => x / 3600 * D2R;
    const ze = as(2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3);
    const z = as(2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3);
    const th = as(2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3);
    const f = ([x, y, w]) => {
      const x1 = x * Math.cos(ze) - y * Math.sin(ze), y1 = x * Math.sin(ze) + y * Math.cos(ze);
      const B = Math.cos(th) * x1 - Math.sin(th) * w, A = y1, C = Math.sin(th) * x1 + Math.cos(th) * w;
      return [B * Math.cos(z) - A * Math.sin(z), B * Math.sin(z) + A * Math.cos(z), C];
    };
    const a = f([1, 0, 0]), b = f([0, 1, 0]), c = f([0, 0, 1]);
    return [[a[0], b[0], c[0]], [a[1], b[1], c[1]], [a[2], b[2], c[2]]];
  }
  const mul = (m, v) => [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
  const len = v => Math.hypot(v[0], v[1], v[2]);
  const unit = v => { const l = len(v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const radec2v = (ra, dec) => [Math.cos(dec * D2R) * Math.cos(ra * D2R), Math.cos(dec * D2R) * Math.sin(ra * D2R), Math.sin(dec * D2R)];
  const v2radec = v => ({ ra: n360(Math.atan2(v[1], v[0]) * R2D), dec: Math.asin(Math.max(-1, Math.min(1, v[2] / len(v)))) * R2D });

  // JPL approximate Keplerian elements (Standish), valid 1800-2050
  // a, e, I, L, long.peri, long.node  and their rates per century
  const EL = {
    mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
    earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
    neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]
  };
  function helio(name, T) {
    const k = EL[name];
    const a = k[0] + k[6] * T, e = k[1] + k[7] * T, I = (k[2] + k[8] * T) * D2R;
    const L = k[3] + k[9] * T, wb = k[4] + k[10] * T, Om = k[5] + k[11] * T;
    const w = (wb - Om) * D2R, O = Om * D2R;
    let M = n360(L - wb); if (M > 180) M -= 360; M *= D2R;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
    return [
      (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
      (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
      (sw * sI) * xp + (cw * sI) * yp];
  }
  const EPS0 = 23.43928 * D2R;
  const ecl2eq = (v, eps = EPS0) => [v[0], v[1] * Math.cos(eps) - v[2] * Math.sin(eps), v[1] * Math.sin(eps) + v[2] * Math.cos(eps)];

  const PLANETS = [
    ['mercury', 'Mercury', i => -0.42 + 0.038 * i - 0.000273 * i * i + 0.000002 * i ** 3],
    ['venus', 'Venus', i => -4.40 + 0.0009 * i + 0.000239 * i * i - 0.00000065 * i ** 3],
    ['mars', 'Mars', i => -1.52 + 0.016 * i],
    ['jupiter', 'Jupiter', i => -9.40 + 0.005 * i],
    ['saturn', 'Saturn', () => -8.88],
    ['uranus', 'Uranus', () => -7.19],
    ['neptune', 'Neptune', () => -6.87]
  ];

  function moon(T) {
    const s = a => Math.sin(a * D2R), c = a => Math.cos(a * D2R);
    const L = 218.32 + 481267.881 * T + 6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T)
      + 0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) - 0.19 * s(357.5 + 35999.05 * T)
      - 0.11 * s(186.5 + 966404.03 * T);
    const B = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T)
      - 0.17 * s(217.6 - 407332.21 * T);
    const P = 0.9508 + 0.0518 * c(135.0 + 477198.87 * T) + 0.0095 * c(259.3 - 413335.36 * T)
      + 0.0078 * c(235.7 + 890534.22 * T) + 0.0028 * c(269.9 + 954397.74 * T);
    const km = 6378.14 / Math.sin(P * D2R);
    const eps = (23.439291 - 0.0130042 * T) * D2R;
    return { v: ecl2eq([c(B) * c(L), c(B) * s(L), s(B)], eps), km, lon: n360(L) };
  }

  // All solar-system bodies, as unit vectors in the equator of date (topocentric for the Moon)
  function bodies(ms, lat, lon) {
    const jd = jdOf(ms), T = cenOf(jd), P = precMatrix(T);
    const earth = helio('earth', T), out = [];
    const R = len(earth);
    const sunG = earth.map(x => -x);
    out.push({ id: 'sun', name: 'Sun', kind: 'sun', v: unit(mul(P, ecl2eq(sunG))), au: R, mag: -26.7, size: 0.533 });
    for (const [id, name, mf] of PLANETS) {
      const h = helio(id, T), g = [h[0] - earth[0], h[1] - earth[1], h[2] - earth[2]];
      const r = len(h), d = len(g);
      const i = Math.acos(Math.max(-1, Math.min(1, (r * r + d * d - R * R) / (2 * r * d)))) * R2D;
      out.push({ id, name, kind: 'planet', v: unit(mul(P, ecl2eq(g))), au: d, sunAu: r, phaseAngle: i, mag: mf(i) + 5 * Math.log10(r * d) });
    }
    const m = moon(T), lst = (gmst(jd) + lon) * D2R, fl = lat * D2R, re = 6378.14;
    const geo = m.v.map(x => x * m.km);
    const topo = [geo[0] - re * Math.cos(fl) * Math.cos(lst), geo[1] - re * Math.cos(fl) * Math.sin(lst), geo[2] - re * Math.sin(fl)];
    const sunV = out[0].v;
    const cosPsi = m.v[0] * sunV[0] + m.v[1] * sunV[1] + m.v[2] * sunV[2];
    const illum = (1 - cosPsi) / 2;
    const sunRa = Math.atan2(sunV[1], sunV[0]) * R2D, moonRa = Math.atan2(m.v[1], m.v[0]) * R2D;
    const waxing = n360(moonRa - sunRa) < 180;
    out.push({ id: 'moon', name: 'Moon', kind: 'moon', v: unit(topo), km: len(topo), illum, waxing, mag: -12.7 * illum ** 0.5, size: 2 * Math.asin(1737.4 / len(topo)) * R2D });
    return out;
  }

  // Sun only (fast), unit vector in the equator of date
  function sunVec(ms) {
    const T = cenOf(jdOf(ms)), e = helio('earth', T);
    return unit(mul(precMatrix(T), ecl2eq([-e[0], -e[1], -e[2]])));
  }

  // Rows of the matrix taking equator-of-date vectors to local East/North/Up
  function enuMatrix(ms, lat, lon) {
    const L = (gmst(jdOf(ms)) + lon) * D2R, f = lat * D2R;
    const sL = Math.sin(L), cL = Math.cos(L), sf = Math.sin(f), cf = Math.cos(f);
    return [[-sL, cL, 0], [-sf * cL, -sf * sL, cf], [cf * cL, cf * sL, sf]];
  }
  function altaz(enu) {
    return { alt: Math.asin(Math.max(-1, Math.min(1, enu[2]))) * R2D, az: n360(Math.atan2(enu[0], enu[1]) * R2D) };
  }

  // Next rise and set (ms) for a fixed RA/Dec. h0 = altitude of the event in degrees.
  function riseSet(ra, dec, lat, lon, ms, h0 = -0.5667) {
    const lst = n360(gmst(jdOf(ms)) + lon);
    let H = n360(lst - ra); if (H > 180) H -= 360;
    const c = (Math.sin(h0 * D2R) - Math.sin(lat * D2R) * Math.sin(dec * D2R)) / (Math.cos(lat * D2R) * Math.cos(dec * D2R));
    const day = 86400000 / 1.00273790935;
    const transit = ms + n360(-H) / 360 * day;
    if (c < -1) return { always: true, transit };
    if (c > 1) return { never: true, transit };
    const H0 = Math.acos(c) * R2D;
    return { rise: ms + n360(-H0 - H) / 360 * day, set: ms + n360(H0 - H) / 360 * day, transit };
  }

  root.Astro = { D2R, R2D, n360, jdOf, cenOf, gmst, precMatrix, mul, unit, len, radec2v, v2radec, bodies, sunVec, enuMatrix, altaz, riseSet, helio };
  if (typeof module !== 'undefined') module.exports = root.Astro;
})(typeof window !== 'undefined' ? window : globalThis);
