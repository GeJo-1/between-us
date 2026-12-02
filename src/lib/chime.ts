let ctx: AudioContext | null = null;

function getContext() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function unlockAudio() {
  const c = getContext();
  if (c && c.state === "suspended") void c.resume();
}

export function playChime() {
  const c = getContext();
  if (!c) return;
  if (c.state === "suspended") void c.resume();

  const master = c.createGain();
  master.gain.value = 0.9;

  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 20;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;

  master.connect(limiter);
  limiter.connect(c.destination);

  const base = c.currentTime + 0.02;
  const notes = [
    { f: 880, t: 0 },
    { f: 1175, t: 0.16 },
    { f: 1568, t: 0.32 },
  ];
  const layers = [
    [1, "sine", 0.7],
    [2, "triangle", 0.25],
    [3, "sine", 0.1],
  ] as const;

  for (const pass of [0, 1.0]) {
    for (const note of notes) {
      for (const [multiple, type, level] of layers) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        const start = base + pass + note.t;

        osc.type = type;
        osc.frequency.value = note.f * multiple;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(level, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);

        osc.connect(gain);
        gain.connect(master);
        osc.start(start);
        osc.stop(start + 0.75);
      }
    }
  }
}