(() => {
  'use strict';

  // The three recordings are embedded by build.cjs. No network or autoplay.
  const bank = /*SOUND_BANK*/{};
  const sounds = {};
  const clips = {
    plunge:[0,.94], out:[1,.324], in:[1.35,.307], valve:[1.7,1.636],
    left:[3.4,.584], right:[4,.595], latch:[4.61,.532]
  };
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const place = x => Math.max(-.78, Math.min(.78, (x - 600) / 615));
  let ctx, master, mix, hall, tide, stream, scene, sleep;
  let muted = false, paused = false, hidden = document.hidden;
  let state = 'surface', leg = 0, risk = 0, current = 0;
  let lastStroke = [0, 0], variant = 0, dives = 0;

  function gain(destination, amount) {
    const node = ctx.createGain();
    node.gain.value = amount;
    node.connect(destination);
    return node;
  }

  function pan(destination, amount) {
    if (!amount || !ctx.createStereoPanner) return destination;
    const p = ctx.createStereoPanner();
    p.pan.value = amount;
    p.connect(destination);
    return p;
  }

  function filter(destination, frequency) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = frequency;
    f.Q.value = -.5;
    f.connect(destination);
    return f;
  }

  // One short stereo reflection. The random stream never touches the route RNG.
  function room() {
    const send = ctx.createConvolver(), rate = ctx.sampleRate;
    const impulse = ctx.createBuffer(2, Math.floor(rate * 1.38), rate);
    let seed = 259;
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < data.length; i++) {
        const t = i / rate - .029;
        if (t > 0) {
          seed = seed * 16807 % 2147483647;
          data[i] = (seed / 1073741824 - 1) * Math.min(1, t * 42) * Math.exp(-4.4 * t);
        }
      }
    }
    send.buffer = impulse;
    send.connect(filter(gain(mix, .42), 2450));
    return send;
  }

  function sample(dest, buffer, t, offset, length, speed = 1) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(dest);
    if (length) source.start(t, offset, length);
    else {
      source.loop = true;
      source.start(t, offset);
    }
    return source;
  }

  function foley(name, time, amount, position, rate = 1) {
    if (!sounds.fx || !scene) return;
    const [offset, length] = clips[name];
    sample(gain(pan(scene.fx, position), amount), sounds.fx, time, offset, length, rate);
  }

  function note(bus, t, f, amount, length, end = f, attack = .008) {
    const osc = ctx.createOscillator();
    const env = gain(bus, 0), a = env.gain;
    osc.frequency.setValueAtTime(f, t);
    if (f !== end) osc.frequency.exponentialRampToValueAtTime(end, t + length * .45);
    a.setValueAtTime(0, t);
    a.linearRampToValueAtTime(amount, t + attack);
    a.exponentialRampToValueAtTime(.00005, t + length * .97);
    a.linearRampToValueAtTime(0, t + length);
    osc.connect(env);
    osc.start(t);
    osc.stop(t + length);
  }

  // The two helmets have different pitch centres. Their replies form a D add9.
  function chime(bus, t, pitch, amount, length = 1.4) {
    const f = hz(pitch);
    note(bus, t, f, amount, length, f * .998, .011);
    note(bus, t, f * 2.009, amount * .29, length * .38);
    note(bus, t, f * 4.12, amount * .085, length * .16, f * 4.06, .0025);
  }

  // The attack of a small bubble is much faster than a pitched chime.
  function fizz(bus, t, strength, size) {
    for (let i = 0; i < 6; i++) {
      const f = (420 + 92 * i + 113 * Math.sin(variant * 5 + i * 19)) * size;
      note(bus, t + .031 * i + .003 * i * i, f, strength / (1 + i * .41),
        .084 - .005 * i, f * 1.19, .002);
    }
  }

  function openScene() {
    const output = gain(mix, 1), colour = filter(output, 11000);
    const fx = gain(output, 1), music = gain(colour, 1);
    const fins = filter(gain(output, .5), 560);
    fx.connect(hall);
    return {output, colour, music, fx, fins, next:ctx.currentTime + .09,
      bar:leg >= 4 ? 4 : leg >= 2 ? 2 : 0, lastRisk:-1, lastFlow:-1, lastDepth:-1};
  }

  function fadeOut(channel, t, seconds) {
    const param = channel.gain;
    param.cancelScheduledValues(t);
    param.setTargetAtTime(0, t, seconds / 6);
  }

  function newDive(startAt) {
    leg = startAt;
    state = 'swim';
    risk = current = 0;
    if (!ctx) return;
    if (scene) fadeOut(scene.output, ctx.currentTime, .15);
    scene = openScene();
    if (!startAt && dives++ % 2) scene.bar = 1;
    lastStroke = [0, 0];
    schedule();
  }

  // Two six-second phrases per region. Take a branch only at a musical seam.
  function musicBar(s, t, index) {
    const length = 6;
    const g = gain(s.music, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + .012);
    g.gain.setValueAtTime(1, t + length - .08);
    g.gain.linearRampToValueAtTime(0, t + length);
    sample(g, sounds.score, t, 6 * index, length);
  }

  function schedule() {
    if (!ctx || !scene || paused || hidden) return;
    const s = scene, now = ctx.currentTime;
    const diving = state === 'swim';
    const target = diving ? leg : -1;
    if (s.lastDepth !== target || s.lastRisk !== risk) {
      const r = diving ? risk : 0;
      const volume = (.81 + .034 * leg) * (1 - r * .79);
      if (diving) s.music.gain.setTargetAtTime(volume, now, .18);
      s.colour.frequency.setTargetAtTime(10800 - r * 9880, now, .23);
      tide.gain.setTargetAtTime(diving ? .10 + leg * .008 : .047, now, .52);
      s.lastDepth = target;
      s.lastRisk = risk;
    }
    if (s.lastFlow !== current) {
      stream.gain.setTargetAtTime(.076 * Math.abs(current), now, .25);
      if (stream.position) stream.position.setTargetAtTime(current * .53, now, .3);
      s.lastFlow = current;
    }
    if (diving && sounds.score && s.next < now + .16) {
      const t = Math.max(now + .005, s.next);
      const first = leg >= 4 ? 4 : leg >= 2 ? 2 : 0;
      if (s.bar < first || s.bar > first + 1) s.bar = first;
      musicBar(s, t, s.bar++);
      s.next = t + 6;
    }
  }

  function setup() {
    const opened = ctx.currentTime, launching = state !== 'swim';
    master = gain(ctx.destination, 0);
    mix = ctx.createDynamicsCompressor();
    mix.threshold.value = -12;
    mix.ratio.value = 4;
    mix.knee.value = 10;
    mix.attack.value = .003;
    mix.release.value = .23;
    mix.connect(master);
    hall = room();
    tide = gain(mix, .052);
    const p = pan(mix, .01);
    stream = gain(filter(p, 1100), 0);
    stream.position = p.pan;
    scene = openScene();
    for (const name of ['fx', 'sea', 'score']) {
      const binary = atob(bank[name]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const context = ctx;
      // Callback form also works on older WebKit. The first input never waits for a decode.
      ctx.decodeAudioData(bytes.buffer, buffer => {
        if (context !== ctx) return;
        sounds[name] = buffer;
        const now = ctx.currentTime;
        if (name === 'sea') {
          sample(tide, buffer, now, 0, 0);
          sample(stream, buffer, now, 6.71, 0, 1.25);
        }
        if (name === 'fx' && launching && state === 'swim' && now - opened < .32)
          foley('plunge', now, .32, 0);
        schedule();
      }, () => {});
    }
    setInterval(schedule, 80);
  }

  function sync() {
    if (!ctx) return;
    const stop = paused || hidden;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(stop || muted ? 0 : .89, now, .009);
    clearTimeout(sleep);
    if (stop) {
      sleep = setTimeout(() => {
        if ((paused || hidden) && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 65);
    } else if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function unlock() {
    if (muted && !ctx) return;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        setup();
      }
      sync();
    } catch {
      ctx?.close?.()?.catch(() => {});
      ctx = null;
    }
  }

  function play(name, id = 0, x = 600, detail = 0) {
    const previous = leg;
    if (name === 'start') newDive(detail);
    if (name === 'catch') leg = Math.min(5, leg + 1);
    if (name === 'rescue' || name === 'lose' || name === 'surface') {
      state = name;
      current = risk = 0;
    }
    if (!ctx || !scene) return;
    const t = ctx.currentTime + .004;
    const position = place(x);
    const bus = pan(scene.fx, position);
    const ring = (n, delay, v, len) => chime(bus, t + delay, n, v, len);
    const take = (clip, v, rate = 1, delay = 0) => foley(clip, t + delay, v, position, rate);
    const jitter = 1 + Math.sin(++variant * 7.18) * .05;
    switch (name) {
      case 'start':
        take('plunge', .32, detail ? 1.24 : 1);
        note(bus, t, 128, .076, .81, 57, .03);
        break;
      case 'send':
        take(id ? 'in' : 'out', .45, (id ? 1.04 : .84) * jitter);
        take('in', .11, 1.49 * jitter, .113);
        fizz(bus, t + .061, .075, .92 * jitter);
        note(bus, t, id ? 161 : 134, .085, .38, id ? 239 : 191);
        break;
      case 'drift': {
        // Follow the bubble across the band. The bed of water stays in place.
        const strength = Math.min(1, Math.abs(detail) / 250);
        const sweep = pan(scene.fx, position || .001);
        if (sweep.pan) {
          sweep.pan.setValueAtTime(position, t);
          sweep.pan.linearRampToValueAtTime(place(x + detail * 1.16), t + .7);
        }
        if (sounds.fx) {
          const [offset, length] = clips[detail > 0 ? 'right' : 'left'];
          sample(gain(sweep, .036 + .064 * strength), sounds.fx, t, offset, length, .75 * jitter);
        }
        fizz(sweep, t + .11, .023 + .027 * strength, (1.05 + .46 * strength) * jitter);
        break;
      }
      case 'catch': {
        const reply = [[69,74,78],[62,69,74],[71,76,81],[66,69,76],[69,74,78],[62,69,74]][previous];
        take('in', .202, 1.34 * jitter);
        ring(reply[0], .014, .103, 1.44);
        ring(reply[1], .136, .074, 1.92);
        if (detail) {
          ring(reply[2], .27, .061, 1.78);
          take('plunge', .16, 1.42, .11);
        }
        break;
      }
      case 'charge':
        take('out', .119, 1.44 * jitter);
        fizz(bus, t, .055, 1.68 * jitter);
        ring(id ? 74 : 71, .036, .039, .64);
        break;
      case 'pop':
        take('latch', .213, 1.79);
        take('right', .15, 1.16);
        note(bus, t, 528, .093, .24, 121, .003);
        break;
      case 'miss':
        take('out', .235, .69 * jitter);
        note(bus, t, 289, .103, .56, 84);
        note(bus, t + .107, 187, .06, .28, 133);
        break;
      case 'pulse':
        note(bus, t, 226, .044 + detail * .065, .178, 154, .012);
        note(bus, t + .171, 242, .024 + detail * .043, .147, 168, .013);
        note(bus, t, 116, .055 + detail * .114, .48, 53, .019);
        note(bus, t + .171, 147, .034 + detail * .067, .32, 78, .017);
        break;
      case 'rescue':
      case 'lose':
      case 'surface': {
        fadeOut(scene.music, t, name === 'surface' ? .63 : 1.24);
        if (name === 'rescue') {
          const ending = gain(scene.output, .96);
          if (sounds.score) sample(ending, sounds.score, t + .23, 36, 12);
          take('plunge', .19, .77, .18);
        } else if (name === 'lose') {
          take('valve', .066, .79);
          ring(59, .11, .069, 1.65);
          ring(50, .58, .077, 3.25);
        } else {
          fadeOut(scene.output, t, .5);
          scene = openScene();
        }
        schedule();
        break;
      }
      case 'home':
        take('latch', .405, .81);
        take('plunge', .18, .8, .015);
        break;
      case 'win':
        ring(69, 0, .052, 2.7);
        ring(74, .31, .053, 3.12);
        break;
      case 'click':
        take('in', .11, 1.43);
        break;
    }
  }

  document.addEventListener('visibilitychange', () => { hidden = document.hidden; sync(); });
  window.seaSound = {
    available:!!(window.AudioContext || window.webkitAudioContext),
    unlock, play,
    mute(on) { muted = !!on; sync(); },
    pause(on) { paused = !!on; sync(); },
    water(pressure, flow) {
      risk = Math.round(pressure * 40) / 40;
      current = Math.round(Math.max(-1, Math.min(1, flow / 265)) * 25) / 25;
    },
    stroke(id, x, speed) {
      if (!ctx || !sounds.fx || !scene || speed < 121) return;
      const now = ctx.currentTime;
      if (now < lastStroke[id]) return;
      const flip = ++variant % 2;
      lastStroke[id] = now + .54 + .18 * flip;
      const [offset, length] = clips[flip ? 'left' : 'right'];
      const amount = .017 + .042 * Math.min(1, speed / 260);
      sample(gain(pan(scene.fins, place(x)), amount), sounds.fx, now, offset, length,
        (id ? 1.06 : .9) + .08 * Math.sin(variant * 14));
    }
  };
})();
