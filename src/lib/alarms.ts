export type AlarmSoundId = "chime" | "bell" | "digital" | "woodblock" | "marimba";

export const ALARM_SOUNDS: Array<{ id: AlarmSoundId; label: string }> = [
  { id: "chime", label: "Soft Chime" },
  { id: "bell", label: "Golden Bell" },
  { id: "digital", label: "Digital Beep" },
  { id: "woodblock", label: "Wood Block" },
  { id: "marimba", label: "Marimba" },
];

type Ctor = typeof AudioContext;

function getCtx(): AudioContext | null {
  try {
    const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    return AC ? new AC() : null;
  } catch {
    return null;
  }
}

function tone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType,
  peak = 0.2
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = freq;
  osc.type = type;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playAlarm(sound: AlarmSoundId) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    switch (sound) {
      case "chime":
        [880, 1108.73, 1318.51].forEach((f, i) => tone(ctx, f, t + i * 0.18, 0.5, "sine"));
        break;
      case "bell":
        [1567.98, 2093].forEach((f, i) => {
          tone(ctx, f, t + i * 0.35, 1.1, "sine", 0.25);
          tone(ctx, f * 2.76, t + i * 0.35, 0.4, "sine", 0.06);
        });
        break;
      case "digital":
        for (let i = 0; i < 4; i++) tone(ctx, 1000, t + i * 0.22, 0.09, "square", 0.12);
        break;
      case "woodblock":
        [0, 0.25, 0.5].forEach((off) => tone(ctx, 1600, t + off, 0.07, "triangle", 0.3));
        break;
      case "marimba":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone(ctx, f, t + i * 0.14, 0.45, "sine", 0.22);
          tone(ctx, f * 4, t + i * 0.14, 0.12, "sine", 0.04);
        });
        break;
    }
  } catch {
    // audio not available
  }
}
