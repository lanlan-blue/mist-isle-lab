// The keeper's watch — an original 16-bar score for fog, lamps and a small radio.
// No samples or network requests. Audio starts only on a call to setEnabled(true).
(() => {
  'use strict';
  const beat = 60 / 76;
  // Bass, close harmony, answering melody. A dash in the melody leaves space.
  const tide = [
    [38, [53, 57, 60, 64], '69 - 72 76 - - 74 -'],
    [34, [53, 57, 62, 65], '- 69 - - 65 - - -'],
    [41, [52, 55, 57, 60], '67 - 69 - - 72 69 -'],
    [36, [52, 55, 57, 62], '67 - - - - - 64 67'],
    [38, [53, 57, 60, 64], '69 - 72 76 - - 79 -'],
    [34, [53, 57, 62, 65], '77 - - 74 - 69 - -'],
    [31, [50, 53, 58, 62], '70 - - 69 67 - 65 -'],
    [33, [52, 55, 61, 64], '64 - - - - 67 69 -'],
    [34, [53, 57, 62, 65], '74 - - 77 76 - 74 -'],
    [36, [52, 55, 59, 62], '72 - - - 67 - - -'],
    [33, [52, 55, 60, 64], '69 - 72 - 76 - - 74'],
    [38, [53, 57, 60, 64], '- 72 69 - - - - -'],
    [31, [50, 53, 58, 62], '67 - 70 74 - - 77 -'],
    [36, [52, 55, 57, 62], '76 - 74 - 72 - - -'],
    [41, [52, 55, 57, 60], '69 - - - 67 - 65 -'],
    [33, [52, 55, 61, 64], '64 - - - - - - -'],
  ].map(([bass, chord, line]) => [bass, chord, line.split(' ').map(Number)]);

  const cues = {
    tap: [[76], 0.052],
    week: [[60, 67, 72], 0.28],
    signal: [[81, 81, 88, 83], 0.2],
    good: [[72, 76, 79, 86], 0.31],
    bad: [[65, 62, 57], 0.34],
    start: [[62, 69, 72, 76, 74], 0.42],
    end: [[74, 72, 69, 65, 67, 69, 74], 0.73],
  };
  let current = null;

  function create(ctx) {
    const output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
    const delay = ctx.createDelay();
    const reflection = ctx.createGain();
    reflection.gain.value = 0.22;
    delay.delayTime.value = beat * 0.75;
    delay.connect(reflection).connect(output);

    // Muted pulse timbre with the upper harmonics rolled off.
    const chip = ctx.createPeriodicWave(
      new Float32Array(8),
      Float32Array.of(0, 1, 0.12, 0.24, 0.05, 0.12, 0.025, 0.06),
    );
    const tick = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.09), ctx.sampleRate);
    const samples = tick.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / samples.length);

    function note(key, at, length, level, color = 'sine', attack = 0.012) {
      const gain = ctx.createGain();
      const voice = ctx.createOscillator();
      if (color === 'chip') voice.setPeriodicWave(chip);
      else voice.type = color;
      voice.frequency.value = 440 * 2 ** ((key - 69) / 12);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(level, at + attack);
      gain.gain.exponentialRampToValueAtTime(0.00001, at + length);
      voice.connect(gain).connect(output);
      if (color === 'chip') gain.connect(delay);
      voice.start(at);
      voice.stop(at + length + 0.01);
    }

    function percussion(at, level) {
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      src.buffer = tick;
      gain.gain.value = level;
      src.connect(gain).connect(output);
      src.start(at);
    }

    function playBeat(n, at) {
      const bar = Math.floor(n / 4);
      const [bass, chord, line] = tide[bar % tide.length];
      const count = n % 4;
      const inward = Math.floor(bar / tide.length) % 2;
      if (!count) {
        note(bass, at, 3.7, 0.116, 'triangle', 0.055);
        chord.forEach((key, i) => note(key, at + 0.034 * i, 4.15, 0.049, 'sine', 0.28));
      }
      if (count === 2) note(bass + 12, at, 1.45, 0.052, 'triangle');
      note(chord[[1, 3, 2, 0][count]] + (inward ? 12 : 0), at + beat * 0.55, 0.65, 0.026);
      for (let i = 0; i < 2; i++) {
        const key = line[count * 2 + i];
        if (key && !(inward && bar % 4 === 1))
          note(key, at + i * beat * 0.55, 1.37, i ? 0.051 : 0.071, inward ? 'sine' : 'chip');
      }
      // Leave the first and last measures free of percussion.
      if (bar % 16 > 1 && bar % 16 < 15) {
        percussion(at + beat * 0.55, 0.016);
        if (count % 2) percussion(at + 0.02, 0.033);
        else note(34, at, 0.25, 0.1);
      }
    }

    // The audio clock owns timing. Skip stale beats after a throttled timer.
    let count = 0,
      next = 0,
      timer;
    function pump() {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.035;
      while (next < ctx.currentTime + 0.25) {
        playBeat(count++, next);
        next += beat;
      }
    }
    return {
      ctx,
      start() {
        output.gain.setTargetAtTime(0.64, ctx.currentTime, 0.055);
        pump();
        timer = setInterval(pump, 90);
      },
      fx(event) {
        if (!Object.hasOwn(cues, event)) return;
        const [keys, length] = cues[event];
        keys.forEach((key, i) => {
          const at = ctx.currentTime + 0.008 + i * length * 0.33;
          note(key, at, length, 0.11, 'sine', 0.006);
          note(key + 12, at, length * 0.52, 0.03, 'triangle', 0.004);
        });
      },
      dispose() {
        clearInterval(timer);
        output.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
        setTimeout(() => ctx.close().catch(() => {}), 90);
      },
    };
  }

  function visibility() {
    if (!current) return;
    const { ctx } = current;
    const change = document.hidden ? ctx.suspend() : ctx.resume();
    change.catch(() => {});
  }
  function stop() {
    current?.dispose();
    current = null;
  }
  document.addEventListener('visibilitychange', visibility);
  // A page kept in the back-forward cache will receive visibilitychange on return.
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) stop();
  });
  window.NightSound = {
    get enabled() {
      return !!current;
    },
    async setEnabled(on) {
      if (!on) {
        stop();
        return false;
      }
      if (current) return true;
      let session;
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        session = current = create(new Context());
        await session.ctx.resume();
        if (current !== session) return false;
        session.start();
        if (document.hidden) visibility();
        return true;
      } catch {
        if (current === session) stop();
        return false;
      }
    },
    fx(event) {
      if (current && !document.hidden) current.fx(event);
    },
  };
})();
