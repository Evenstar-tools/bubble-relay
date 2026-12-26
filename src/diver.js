(() => {
  'use strict';

  const { sin, cos, PI, atan2, hypot, min, max } = Math;
  const clamp = (x, a, b) => min(b, max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const suits = [
    ['#ffb368', '#ff7033', '#e3361c', '#941c19', '#551b26'],
    ['#95fff0', '#27e3e3', '#00b7c8', '#036888', '#033d59']
  ];
  const gold = ['#fff4ab', '#ffcc5b', '#c57925', '#754024', '#40252a'];
  const leather = ['#b58150', '#684431', '#342b2d', '#162331'];
  const cache = new Map();
  const poses = new WeakMap();

  // Paint the surfaces of the articulated pieces once, at title-screen resolution.
  // A fixed grain moves with each piece so it doesn't shimmer as the diver swims.
  let grain;
  function paper() {
    if (grain) return grain;
    grain = document.createElement('canvas');
    grain.width = grain.height = 192;
    const g = grain.getContext('2d');
    const pixels = g.createImageData(192, 192);
    let seed = 712;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const light = random() > 0.55;
      pixels.data[i] = light ? 255 : 32;
      pixels.data[i + 1] = light ? 232 : 23;
      pixels.data[i + 2] = light ? 182 : 17;
      pixels.data[i + 3] = random() ** 2 * 55;
    }
    g.putImageData(pixels, 0, 0);
    return grain;
  }

  function piece(name, x, y, w, h, paint) {
    const canvas = document.createElement('canvas');
    const scale = 6;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const c = canvas.getContext('2d');
    c.scale(scale, scale);
    c.translate(-x, -y);
    c.lineCap = c.lineJoin = 'round';
    const ramp = (g, colors) => {
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    };
    const line = (x1, y1, x2, y2, colors) => ramp(c.createLinearGradient(x1, y1, x2, y2), colors);
    const glow = (a, b, r, colors) => ramp(c.createRadialGradient(a, b, 0, a, b, r), colors);
    const finish = (p, fill, stroke, thickness) => {
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = thickness;
        c.stroke(p);
      }
    };
    const oval = (a, b, rx, ry, fill, stroke, thickness = 0.5, turn = 0) => {
      const p = new Path2D();
      p.ellipse(a, b, rx, ry, turn, 0, 2 * PI);
      finish(p, fill, stroke, thickness);
    };
    const path = (d, fill, stroke, thickness = 0.5) => finish(new Path2D(d), fill, stroke, thickness);
    const pen = (d, stroke, thickness) => path(d, null, stroke, thickness);
    const stud = (a, b, r) => {
      oval(a, b + r * 0.36, r * 1.12, r * 1.18, '#351720c0');
      oval(a, b, r, r, glow(a - 0.31 * r, b - 0.5 * r, r * 1.45, gold));
    };
    c.save();
    paint({ c, oval, path, pen, line, glow, stud });
    c.restore();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = c.createPattern(paper(), 'repeat');
    c.scale(0.28, 0.28);
    c.fillRect(x / 0.28, y / 0.28, w / 0.28, h / 0.28);
    cache.set(name, { canvas, x, y, w, h });
  }

  function helmet() {
    piece('shell', -27, -27, 54, 54, ({ oval, pen, line, glow, stud }) => {
      oval(0, 0, 25.55, 25.55, glow(-6, -18, 44, [
        '#ffde81', '#eb9535', '#b26225', '#85401e', '#512726', '#362127'
      ]), line(0, -25, 0, 25, ['#fff3b1', '#f1ab52', '#814520', '#d18030']), 0.85);
      oval(0, 0, 25, 25, line(0, -25, 0, 25, ['#fffadc5f', '#fffff400', '#5c1d1200', '#161d365c']));
      oval(-6, -18, 11, 4.6, glow(-5, -19, 10, ['#fff7b5b0', '#ffc65200']), null, 0, -0.32);
      for (const d of ['M-9 -23.4 Q-24 -10 -17 11', 'M-6 -23.4 Q4 -16 5 -3', 'M-24.6 -5.8 Q-15 -14.4 3 -11.8 Q16 -10 24.5 -5']) {
        pen(d, '#45201b88', 1.2);
        pen(d, '#ffc26abb', 0.45);
      }
      oval(-7.9, -23.1, 5.1, 1.86, '#873e17', '#f5b249', 0.55, -0.32);
      oval(-8.25, -23.9, 4.7, 1.18, line(-10, -25, -7.5, -22, gold), '#ffe897', 0.5, -0.32);
      oval(-8, -24.1, 1.55, 0.57, '#69361e', null, 0, -0.32);
      pen('M-21.1 -12.9 Q-17.4 -20 -8.3 -23.1 M-3 -24.7 Q7 -26 15 -19.7', '#ffefa2ba', 1.1);
      pen('M-24.5 0 Q-24 10.4 -17.1 17.4', '#8ec7b655', 0.75);
      for (const [x, y] of [[-17.2, -9], [-11.8, -10.8], [-18.8, -3.9], [-13.8, 15], [-16, -15.9], [18.9, -12.8], [14.6, 16.6]]) stud(x, y, 0.8);
      pen('M-12 -18 l2 -1 M-13 -15 l3 -0.7 M-3 -16 l4 -0.3 M-3 -14.8 l1 -0.1 M-17 13 l2 1.6', '#ffe6a483', 0.48);
    });

    piece('vent', -9, -12, 18, 24, ({ oval, pen, line }) => {
      oval(1, 1.1, 7.6, 9.8, '#1811227a');
      oval(0.6, 0, 7.7, 9.5, line(0, -10, 0, 9, gold), '#472423', 0.7);
      oval(-1, -0.35, 6.7, 8.8, '#7b4322', line(0, -9, 0, 9, ['#fff09d', '#e99b43', '#a45724']), 1.45);
      oval(-1.3, -0.2, 5.74, 7.38, line(0, -6, 0, 6, ['#101c28', '#2f2327']));
      pen('M-5 -6.4 L2.6 6 M-5.3 5.3 L2.3 -6.4', '#ce8235', 1.1);
      pen('M-6.3 -4.9 Q-4.6 -8 -1.9 -8.6', '#fff39b', 0.9);
    });

    piece('visor', -22, -22, 44, 44, ({ oval, pen, path, line, glow, stud }) => {
      oval(-0.8, 0.9, 20.6, 19.6, '#30161b9c');
      oval(-0.3, 0, 20.05, 19.4, line(-4, -18, 4, 19, ['#fff09a', '#ffbe59', '#a45525', '#71371b', '#dd7d20']), '#77341c', 0.7);
      oval(0, -0.35, 19.65, 19.1, null, line(-8, -16, 9, 14, ['#fffad5', '#ffd365', '#8e471b']), 0.72);
      for (let i = 0; i < 12; i++) {
        const a = i * PI / 6 + 0.12;
        stud(18.38 * cos(a), 17.95 * sin(a) - 0.28, 0.78);
      }
      oval(0.6, 0.5, 16.8, 16.63, '#45241a', line(-6, -15, 2, 16, ['#672910', '#9c561a', '#ffe37c']), 1);
      oval(0.75, 0.76, 16.15, 15.85, glow(3, 12, 25, ['#492b20', '#241d1f', '#0e151d', '#091420']), '#eda43e', 0.58);
      oval(-0.15, -0.8, 14.85, 14.35, line(0, -16, -5, 13, ['#95ced83b', '#38607300', '#131a2000', '#f3862716']));
      path('M-12 -4 Q-8 -15 3 -13 Q-6 -11 -8 -5 Q-10 -2 -12 -4', '#fff6cf2c');
      oval(-8.5, -8.05, 2.9, 0.92, '#fffae6a0', null, 0, -0.7);
      oval(-11.3, -4.75, 0.75, 0.79, '#fff3ce9e');
      pen('M-11.5 10.7 Q-4 19 6 15.7', '#ffd268', 0.75);
      pen('M13.5 -6.5 Q16 -2.3 15 2', '#afeef946', 0.63);
    });
    piece('eye', -9, -11, 18, 22, ({ oval, line, glow }) => {
      oval(0, 0, 8.7, 9.8, glow(0, 0, 8.6, ['#ffbd42ae', '#ff932139', '#ff8b1000']));
      oval(0, 0, 2.57, 4.88, line(0, -4.8, 0, 5, ['#fffcc6', '#ffea93', '#ffc150']), '#ffdb74', 0.32);
      oval(-0.55, -1.35, 1.05, 2.15, '#ffffc078');
    });
  }

  function equipment() {
    piece('tank', -9, -20, 18, 40, ({ c, oval, pen, line, path }) => {
      const brass = line(-7, 0, 7, 0, ['#734029', '#ffd96f', '#c68a33', '#76411e', '#442729']);
      path('M-2 -12 V-18 H2 V-12', brass, '#2e2722', 0.65);
      path('M-4 -17 H4 V-15 H-4Z', brass, '#46352d', 0.53);
      path('M-7 -8 C-7 -16 7 -16 7 -8 V10 C7 19 -7 19 -7 10 Z', brass, '#492525', 0.82);
      pen('M-6 -8 Q-5 -13 1 -13', '#fff388', 0.74);
      for (const y of [-6, 8]) {
        c.save();
        c.translate(0, y);
        path('M-7.4 -1.6 Q0 -0.6 7.5 -1.6 V2 Q0 3 -7.4 2 Z', line(-7, 0, 7, 0, leather), '#201c23', 0.56);
        pen('M-7 -1.6 Q0 -0.5 7 -1.6', '#ffbb4a', 0.67);
        c.restore();
      }
      oval(-3.8, 0.3, 0.96, 3.6, '#fff3b94f');
    });
    piece('collar', -19, -7, 38, 15, ({ path, pen, line, stud }) => {
      path('M-17 -5 Q0 4 17 -5 L18 0 Q0 11.2 -18 0Z', line(-14, -6, 18, 4, gold), '#3c2324', 0.75);
      pen('M-17 -0.5 Q0 10 17 -0.5', '#ffcc68', 0.91);
      for (const x of [-12, -4, 4, 12]) stud(x, 2.8 - x * x / 64, 0.68);
    });
    piece('cuff', -8, -5, 16, 10, ({ path, pen, line }) => {
      path('M-6.3 -3.5 Q0 -5.3 6.3 -3.5 Q8 -0.3 6.3 2.6 Q0 5.2 -6.3 2.6 Q-7.9 0 -6.3 -3.5Z',
        line(-7, 0, 7, 0, ['#885432', '#ffe785', '#e9ac42', '#8c4f26']), '#57321f', 0.68);
      pen('M-5 -3.2 Q-3.3 -4 3 -3.5', '#fff7a2', 0.68);
      pen('M-6 1.9 Q0 4 6 1.9', '#803e25', 0.63);
    });
    piece('hand', -9, -3, 18, 19, ({ path, pen, glow }) => {
      path('M-4.3 -2 C-4.6 0 -5.3 1 -5.6 3 Q-9 7 -7.1 8 Q-5.7 8.8 -4 6.3 L-3.8 11.8 Q-3.1 14.5 -1.6 13.3 L-1.4 8 L-1.1 13 Q0.7 15 1.4 12.7 L1.6 7.8 L2.1 12 Q3.3 13.8 4.2 11.5 L4.1 6.5 Q5.8 11.7 7.5 10.1 Q8.3 9.2 5.2 4.1 L3.7 -2Z',
        glow(-2, 7, 11, ['#ffe186', '#ffc148', '#cc832c', '#8b4d29']), '#522f23', 0.59);
      pen('M-6.7 6.3 Q-3.5 1.5 -1.5 3.4', '#fff2a7', 0.84);
      pen('M-3.2 6.1 Q-1 5.5 0.5 7', '#aa6224', 0.49);
      pen('M-3 8 L-3 11.6 M-0.35 9 L-0.3 12.5 M2.8 8.5 L2.9 11.4', '#fff7aa8a', 0.64);
    });
    piece('fin', -11, -5, 22, 31, ({ path, line, pen, oval }) => {
      path('M-4 -2 Q-6 8 -9.2 21 Q-9.6 24 -6.7 23 Q-4 21.7 -1 23.1 Q1 24 3.8 22.8 Q5.8 22 8.2 23 Q10.3 23.2 9.3 20 L4 -2Z',
        line(-8, 0, 9, 1, ['#fdd261', '#b57e35', '#ddaa4b', '#a66c29', '#f0b74e']), '#5d3927', 0.84);
      pen('M-4.3 1 Q-5.5 7 -8.7 21 M-1 3 Q-2 11 -2.7 21 M2 2 Q3.7 9 4.3 20', '#ffe27a', 0.74);
      pen('M-0.25 3 Q-1 11 -1.9 21 M2.9 2 Q4.6 9 5.1 20', '#825320', 0.85);
      oval(0, 0, 4.6, 4.1, '#8e5726', '#46302b', 0.7);
      oval(-0.35, -1, 4.08, 2.9, line(-4, 0, 5, 2, gold));
    });
  }

  function clothes(suit, id) {
    piece('coat' + id, -18, -19, 36, 38, ({ oval, path, pen, line, glow }) => {
      oval(0, 0, 15.9, 17.4, glow(-5, -7, 24, suit), suit[4], 0.88);
      pen('M-11 -11 Q-5 -5 -9.5 8 M11 -11 Q5 -5 9.5 8', '#3b1f24', 4.6);
      pen('M-11 -11 Q-5 -5 -9.5 8 M11 -11 Q5 -5 9.5 8', '#664531', 3.1);
      pen('M-12 -11 Q-6 -5 -10 8 M10 -11 Q4 -5 9 8', '#cf9051', 0.65);
      pen('M-12 -3 Q0 1 12 -3', '#49322b', 2.25);
      path('M-14.8 4.5 Q0 9.8 14.8 4.5 L12.6 10.2 Q0 15 -12.6 10.2Z', line(-14, 0, 14, 0, leather), '#31212b', 0.77);
      path('M-4.2 6.4 H4.2 V12.9 H-4.2Z M-2.5 8 V11.4 H2.5 V8Z', line(-4, 6, 3, 14, gold), '#5f2f1b', 0.33);
      for (const x of [-8.4, 8.4]) {
        oval(x, -1.9, 2.84, 2.94, '#ab642d', '#412021', 0.45);
        oval(x, -2.07, 1.82, 1.77, '#42292a', '#ffdc71', 0.73);
      }
      pen('M-2.4 -1 H2.4', '#ffdb69', 1.16);
    });
    piece('sleeve' + id, -7, -7, 14, 30, ({ path, line, pen }) => {
      path('M-6.1 0 C-6.1 -8.3 6.1 -8 6.1 0 Q6.8 6 5.1 15 C5.2 22.5 -5.1 22.5 -5 15 Q-6.4 8 -6.1 0Z',
        line(-6, 2, 6, 0, [suit[3], suit[1], suit[2], suit[3], suit[4]]), suit[4], 0.57);
      pen('M-5.6 2 Q-6 -4.2 -1 -5.3', suit[0], 0.8);
      pen('M-5.4 10 Q-2.5 12 0.9 11 M0 13 Q2 13.2 4 11', '#35152653', 0.72);
      pen('M-4.8 9.6 Q-2.5 11.3 -1 11', '#fff4c956', 0.63);
    });
  }

  function stamp(c, name, x, y, angle = 0, sx = 1, sy = 1) {
    const p = cache.get(name);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(sx, sy);
    c.drawImage(p.canvas, p.x, p.y, p.w, p.h);
    c.restore();
  }

  // Keep only the pose between frames. Position and scale always come directly
  // from the game so the visual centre of the helmet is also the hit target.
  function pose(c, d, t, id) {
    let pair = poses.get(c);
    if (!pair) poses.set(c, pair = []);
    const vx = clamp((d.vx || 0) / 220, -1, 1);
    const vy = clamp((d.vy || 0) / 220, -1, 1);
    const speed = min(1, hypot(vx, vy));
    const dir = d.dir < 0 ? -1 : 1;
    const panic = clamp(d.panic || 0, 0, 1);
    const reach = clamp(d.reach || 0, 0, 1);
    const ax = d.aimX ?? dir;
    const ay = d.aimY ?? 0;
    const pitch = dir * clamp(0.28 + 0.99 * Math.abs(vx) + 1.32 * max(0, vy) + 0.32 * vy + reach * 0.21 * ay, 0.05, 2.16);
    let p = pair[id];
    if (!p || t < p.t || t - p.t > 0.32) {
      p = pair[id] = { t, dir, pitch, speed, panic, reach, ax, ay, vy, phase: 2.8 * t + 2 * id, arms: {} };
    } else {
      const dt = t - p.t;
      const follow = 1 - Math.exp(-14 * dt);
      const quick = 1 - Math.exp(-31 * dt);
      p.t = t;
      p.dt = dt;
      p.dir += clamp((dir - p.dir) * follow, -8.5 * dt, 8.5 * dt);
      p.speed = mix(p.speed, speed, follow);
      p.panic = mix(p.panic, panic, follow);
      const turn = (pitch - p.pitch) * (1 - Math.exp(-8 * dt));
      p.pitch += clamp(turn, -7.5 * dt, 7.5 * dt);
      p.vy = mix(p.vy, vy, follow);
      p.ax = mix(p.ax, ax, quick);
      p.ay = mix(p.ay, ay, quick);
      p.reach = mix(p.reach, reach, quick);
      p.phase += dt * (2.8 + p.speed * 6 + p.panic * 3.3);
    }
    return p;
  }

  function leg(c, side, p, sleeve, tips, pitch) {
    const strength = 0.12 + p.speed * 0.24 + p.panic * 0.08;
    const kick = side * strength * sin(p.phase);
    const hip = -side * 0.18 + kick - 0.18 * p.dir;
    const knee = hip + 0.38 * p.dir + side * strength * sin(p.phase - 1.36);
    const fin = knee + 0.16 * p.dir + side * 0.19 * sin(p.phase - 2.4) - side * 0.14;
    const x = side * 6.5, y = 41;
    const kx = x - 10 * sin(hip), ky = y + 10 * cos(hip);
    const fx = kx - 10 * sin(knee), fy = ky + 10 * cos(knee);
    c.save();
    c.translate(fx, fy);
    c.rotate(knee);
    c.fillStyle = '#27252a';
    c.fillRect(-3.65, -6.4, 7.3, 8.4);
    c.restore();
    stamp(c, sleeve, kx, ky, knee, 0.85, 0.44);
    stamp(c, sleeve, x, y, hip, 1.06, 0.72);
    stamp(c, 'fin', fx, fy, fin, side * 0.9, 0.88);
    if (tips) {
      const tx = fx - 20 * sin(fin), ty = fy + 20 * cos(fin);
      tips.push({x: tx * cos(pitch) - ty * sin(pitch), y: tx * sin(pitch) + ty * cos(pitch)});
    }
  }

  function arm(c, side, p, sleeve, pitch) {
    const localAim = p.ax * cos(pitch) + p.ay * sin(pitch);
    const up = p.ax * sin(pitch) - p.ay * cos(pitch);
    const choice = clamp(side * (p.ax * 2.3 + p.dir * 1.1), -1, 1);
    const prev = p.arms[side];
    const target = p.reach * (0.5 + 0.5 * choice);
    const reach = prev ? prev.reach + clamp(target - prev.reach, -9 * p.dt, 9 * p.dt) : target;
    const wave = sin(p.phase * 0.5 + side * 1.24);
    const sweep = 0.76 + 0.16 * wave + 0.21 * p.panic + side * p.dir * (0.3 + 0.34 * p.speed);
    // The target direction is relative to the helmet, not the shoulder. Keep
    // the elbow outside the shell even when reaching almost straight upwards.
    const aim = clamp(atan2(max(0.08, localAim * side - 0.36), -up - 0.38), 0.22, 2.72);
    let a = -side * mix(sweep, aim - 0.25, reach);
    let b = -side * mix(sweep - 0.53 + 0.21 * sin(p.phase * 0.5 + side * 1.24 - 0.7), aim + 0.21, reach);
    if (prev) {
      // Limit angular speed when a pass crosses from one side to the other.
      a = prev.a + clamp(a - prev.a, -11 * p.dt, 11 * p.dt);
      b = prev.b + clamp(b - prev.b, -14 * p.dt, 14 * p.dt);
    }
    p.arms[side] = { a, b, reach };
    const hand = b + side * (0.14 + 0.15 * wave) * (1 - reach);
    const x = side * (12 + 4.5 * reach);
    const y = 24 - 6 * reach;
    const length = 12.4 + 4.5 * reach;
    const ex = x - sin(a) * length, ey = y + cos(a) * length;
    const wx = ex - sin(b) * length, wy = ey + cos(b) * length;
    stamp(c, sleeve, x, y, a, 1.04, length / 15.5);
    stamp(c, sleeve, ex, ey, b, 0.87, length / 15.5);
    stamp(c, 'hand', wx, wy, hand, side * (0.78 + 0.22 * reach), 0.78 + 0.25 * reach);
    stamp(c, 'cuff', wx, wy, b, 0.94, 0.95);
  }

  function face(c, p, breath, t, id, happy) {
    const gaze = mix(p.dir, p.ax, p.reach * 0.57);
    const look = mix(0.67 * p.vy, p.ay, p.reach) + breath * 0.055;
    const tilt = (look * 0.36 - 0.08) * p.dir + breath * 0.027;
    const blink = clamp(Math.abs(((t + id * 2.37 + 4.8) % 5.6) - 2.8) * 18, 0.1, 1);
    c.save();
    c.rotate(tilt);
    stamp(c, 'shell', 0, 0);
    for (const side of [-1, 1]) {
      const width = min(1, 0.62 - side * gaze * 0.89);
      if (width > 0.01) stamp(c, 'vent', side * (24.3 - 2.3 * width), 0.3 - look * 4, side * 0.18, -side * width, 0.96);
    }
    c.translate(gaze * 8.2, look * 6);
    c.scale(1 - 0.106 * Math.abs(gaze), 1 - 0.08 * Math.abs(look));
    stamp(c, 'visor', 0, 0);
    for (const side of [-1, 1]) {
      const size = 1 + 0.16 * p.panic;
      const x = side * 5.85 + 2.8 * gaze, y = 1.15 + 3.45 * look;
      if (happy) {
        c.strokeStyle = '#ffed9c';
        c.lineWidth = 2.7;
        c.beginPath();
        c.moveTo(x - 3, y + 1.4);
        c.quadraticCurveTo(x, y - 4.9, x + 3, y + 1.4);
        c.stroke();
      } else stamp(c, 'eye', x, y, -0.13 * p.dir, size, blink * size);
    }
    c.restore();
  }

  window.drawDiver = function drawDiver(c, d, t = 0) {
    if (!cache.size) {
      helmet();
      equipment();
      suits.forEach(clothes);
    }
    const id = d.id === 1 ? 1 : 0;
    const p = pose(c, d, t, id);
    const breath = sin(t * 1.86 + 2.55 * id);
    const pitch = p.pitch + 0.063 * breath + 0.04 * p.panic * sin(p.phase);
    const sleeve = 'sleeve' + id;
    c.save();
    c.translate(d.x, d.y);
    c.scale(d.scale ?? 1, d.scale ?? 1);
    c.save();
    c.rotate(pitch);
    leg(c, -1, p, sleeve, d.tips, pitch);
    leg(c, 1, p, sleeve, d.tips, pitch);
    stamp(c, 'tank', -18 * p.dir, 31, p.dir * 0.13);
    stamp(c, 'coat' + id, 0, 30, 0, 1 + breath * 0.018, 1);
    arm(c, -1, p, sleeve, pitch);
    arm(c, 1, p, sleeve, pitch);
    stamp(c, 'collar', 0, 21.7);
    c.restore();
    face(c, p, breath, t, id, d.happy);
    c.restore();
  };
})();
