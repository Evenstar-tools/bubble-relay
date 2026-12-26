(() => {
  'use strict';

  // D 大调五声音阶。两人的接气音分别停在 A 和 D，合起来是开场的动机。
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const score = [
    [[38, 57, 64], [[1.4, 62], [2.13, 69], [3.72, 74]]],
    [[35, 54, 62], [[.84, 71], [2.3, 69], [3.1, 66], [5.51, 64]]],
    [[31, 50, 59], [[2.34, 62], [3.08, 66], [5.36, 69]]],
    [[33, 52, 62], [[1.52, 64], [2.3, 59]]],
    [[38, 54, 62], [[.86, 69], [1.57, 74], [3.85, 76], [4.57, 74]]],
    [[35, 50, 57], [[2.3, 66], [3.88, 64], [4.69, 62]]],
    [[31, 50, 64], [[.84, 59], [2.3, 62], [3.09, 69]]],
    [[33, 52, 59], [[1.53, 66], [2.31, 64], [4.62, 62]]]
  ];
  let ctx, noise, room, scene, sleep;
  let muted = false, paused = false, risk = 0, phrase = 0;

  // 海流和混响只在首次手势生成，独立噪声序列不影响游戏随机数。
  function buffers() {
    let seed = 527;
    const white = () => (seed = seed * 16807 % 2147483647) / 1073741824 - 1;
    const rate = ctx.sampleRate;
    noise = ctx.createBuffer(1, rate * 3, rate);
    room = ctx.createBuffer(2, Math.floor(rate * 2.4), rate);
    const water = noise.getChannelData(0);
    for (let i = 0; i < water.length; i++) water[i] = white();
    for (let side = 0; side < 2; side++) {
      const impulse = room.getChannelData(side);
      for (let i = 0; i < impulse.length; i++) {
        const t = i / rate - .025;
        if (t > 0) impulse[i] = white() * Math.min(1, t * 40) * Math.exp(-2.95 * t);
      }
    }
  }

  function gain(to, amount) {
    const g = ctx.createGain();
    g.gain.value = amount;
    g.connect(to);
    return g;
  }

  function filter(to, type, frequency, q = .6) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  }

  function openScene() {
    const live = new Set();
    const main = gain(ctx.destination, 0);
    const mix = ctx.createDynamicsCompressor();
    mix.threshold.value = -11;
    mix.knee.value = 10;
    mix.ratio.value = 5;
    mix.connect(main);
    const hall = ctx.createConvolver();
    hall.buffer = room;
    hall.connect(filter(gain(mix, .65), 'lowpass', 2400));
    const music = gain(mix, 1), effects = gain(mix, 1);
    music.connect(hall);
    effects.connect(gain(hall, .58));
    main.gain.linearRampToValueAtTime(.84, ctx.currentTime + .025);

    function run(node, to, t, duration) {
      node.connect(to);
      live.add(node);
      node.onended = () => live.delete(node);
      node.start(t);
      if (duration) node.stop(t + duration);
    }

    function voice(bus, t, f, volume, attack, length, pan = 0, end = f) {
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        p.connect(bus);
        bus = p;
      }
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(f, t);
      if (end !== f) osc.frequency.exponentialRampToValueAtTime(end, t + length * .57);
      const env = gain(bus, 0);
      const a = env.gain;
      a.setValueAtTime(0, t);
      a.linearRampToValueAtTime(volume, t + attack);
      if (attack > .4) a.linearRampToValueAtTime(volume * .69, t + length * .61);
      else a.exponentialRampToValueAtTime(.00004, t + length * .99);
      a.linearRampToValueAtTime(0, t + length);
      run(osc, env, t, length);
    }

    // 类似毡槌敲击的短泛音比基音先消散。
    function bell(bus, t, note, strength, pan, length = 3.1) {
      const f = hz(note);
      voice(bus, t, f, strength, .013, length, pan, f * .998);
      voice(bus, t, f * 2.006, strength * .29, .007, length * .42, pan);
      voice(bus, t, f * 4.073, strength * .09, .003, length * .125, pan);
    }

    function water(t, strength, length, frequency) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const env = gain(mix, 0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(strength, t + length * .29);
      env.gain.linearRampToValueAtTime(0, t + length);
      const band = filter(env, 'bandpass', frequency, .95);
      band.frequency.setValueAtTime(frequency, t);
      band.frequency.exponentialRampToValueAtTime(frequency * .43, t + length);
      run(src, band, t, length);
    }

    let next = ctx.currentTime + .15, beat = 0, lastRisk = 0;
    function schedule() {
      const now = ctx.currentTime;
      if (risk !== lastRisk) {
        music.gain.setTargetAtTime(1 - risk * .49, now, .35);
        lastRisk = risk;
      }
      if (next < now + .28) {
        const t = Math.max(now, next);
        const [chord, notes] = score[phrase % score.length];
        const reprise = Math.floor(phrase / score.length) % 2;
        chord.forEach((n, i) => {
          const f = hz(n);
          const pan = [0, -.42, .42][i], volume = [.024, .013, .0085][i];
          voice(music, t + i * .21, f, volume, 2.2, 10.3, pan, f * .997);
          voice(music, t + i * .29, f * 2.006, volume * .4, 2.9, 9.5, -pan);
        });
        notes.forEach(([offset, n], i) => {
          if (reprise && i === 1 && phrase % 2) return;
          bell(music, t + offset, n, i ? .025 : .032, (phrase + reprise) % 2 ? .26 : -.26, 4.6);
        });
        water(t, .083, 10.8, 185);
        water(t + 2.7, .025, 5.3, 682);
        next = t + (reprise ? 8.35 : 7.8);
        phrase++;
      }
      if (risk > .32 && beat < now + .08) {
        const t = Math.max(now, beat);
        const volume = (risk - .32) * .145;
        voice(mix, t, 106, volume, .021, .45, 0, 51);
        voice(mix, t + .183, 134, volume * .51, .03, .36, 0, 72);
        beat = t + 1.48 - risk * .79;
      }
    }
    schedule();
    const timer = setInterval(schedule, 100);

    function play(name, id) {
      const t = ctx.currentTime + .005;
      const pan = id ? .22 : -.22;
      const ring = (n, delay, v, len) => bell(effects, t + delay, n, v, pan, len);
      const drop = (f, delay, v, length, ratio = 1.7) =>
        voice(effects, t + delay, f, v, .005, length, pan, f * ratio);
      switch (name) {
        case 'start':
          water(t, .14, 1.32, 580);
          ring(50, 0, .09, 3.9); ring(57, .22, .065); ring(62, .61, .054);
          break;
        case 'swap':
          drop(id ? 288 : 390, 0, .057, .18, id ? 1.38 : .75);
          break;
        case 'send':
          water(t, .145, .4, 930);
          drop(id ? 186 : 147, 0, .123, .21, 1.95);
          drop(id ? 337 : 280, .07, .049, .16);
          break;
        case 'catch':
          drop(330, 0, .1, .13, 2.2);
          ring(id ? 69 : 62, .028, .118, 1.62);
          ring(id ? 74 : 69, .165, .099, 2.65);
          water(t + .03, .093, .56, 1250);
          break;
        case 'miss':
          drop(232, 0, .083, .36, .43);
          water(t, .092, .38, 490);
          break;
        case 'charge':
          drop(235, 0, .076, .17);
          ring(id ? 71 : 66, .061, .073, 1.6);
          break;
        case 'gate':
          water(t, .18, 1.4, 470);
          ring(45, 0, .115); ring(57, .15, .07); ring(64, .36, .065);
          break;
        case 'home':
          ring(50, 0, .1); ring(id ? 66 : 62, .14, .09); ring(69, .43, .077);
          break;
        case 'win':
          [38, 57, 62, 66, 69, 74].forEach((n, i) => ring(n, [0, .09, .3, .51, .94, 1.6][i], .12 - i * .01, 5.5));
          water(t + .35, .14, 3.6, 840);
          break;
        case 'lose':
          water(t, .17, 2.8, 320);
          ring(59, 0, .083); ring(54, .48, .074); ring(47, 1.15, .068, 4.5);
          break;
        case 'click':
          drop(437, 0, .045, .082, .8);
          break;
      }
    }

    function stop() {
      clearInterval(timer);
      const t = ctx.currentTime;
      main.gain.cancelScheduledValues(t);
      main.gain.setTargetAtTime(0, t, .003);
      for (const source of live) source.stop(t + .02);
      setTimeout(() => main.disconnect(), 30);
    }
    return { play, stop };
  }

  function sync(reset = false) {
    if (!ctx) return;
    if (scene && (muted || paused || reset)) {
      scene.stop();
      scene = null;
    }
    if (muted || paused) {
      if (!sleep) sleep = setTimeout(() => {
        sleep = null;
        if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 60);
    } else {
      clearTimeout(sleep);
      sleep = null;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (!scene) scene = openScene();
    }
  }

  window.seaSound = {
    unlock() {
      try {
        if (!ctx) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          if (!Audio) return;
          ctx = new Audio();
          buffers();
        }
        sync();
      } catch {
        ctx?.close?.()?.catch(() => {});
        ctx = null;
      }
    },
    mute(on) { muted = !!on; sync(); },
    pause(on) { paused = !!on; sync(); },
    danger(n) { risk = Math.max(0, Math.min(1, Number(n) || 0)); },
    play(name, id = 0) {
      if (name === 'start' || name === 'win' || name === 'lose') risk = 0;
      if (name === 'start') {
        phrase = 0;
        sync(true);
      }
      if (scene) scene.play(name, id);
    }
  };
})();
