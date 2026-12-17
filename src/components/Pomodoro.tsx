import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Volume2 } from "lucide-react";
import { Card, SkiButton, inputClass, inputStyle } from "./ui";
import { ALARM_SOUNDS, playAlarm, type AlarmSoundId } from "../lib/alarms";

export default function Pomodoro() {
  const [focusMin, setFocusMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [sound, setSound] = useState<AlarmSoundId>("chime");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => {
    const saved = window.localStorage.getItem("ski_alarm_sound");
    if (saved && ALARM_SOUNDS.some((s) => s.id === saved)) {
      setSound(saved as AlarmSoundId);
    }
  }, []);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev > 1) return prev - 1;
        // phase complete
        playAlarm(soundRef.current);
        if (phaseRef.current === "focus") {
          setSessions((s) => s + 1);
          setPhase("break");
          return breakMin * 60;
        } else {
          setPhase("focus");
          return focusMin * 60;
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running, focusMin, breakMin]);

  function pickSound(id: AlarmSoundId) {
    setSound(id);
    window.localStorage.setItem("ski_alarm_sound", id);
    playAlarm(id);
  }

  function reset() {
    setRunning(false);
    setPhase("focus");
    setRemaining(focusMin * 60);
  }

  function switchPhase(p: "focus" | "break") {
    setRunning(false);
    setPhase(p);
    setRemaining((p === "focus" ? focusMin : breakMin) * 60);
  }

  const total = (phase === "focus" ? focusMin : breakMin) * 60;
  const progress = total > 0 ? 1 - remaining / total : 0;
  const mm = Math.floor(remaining / 60).toString().padStart(2, "0");
  const ss = (remaining % 60).toString().padStart(2, "0");
  const size = 220;
  const radius = 96;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-4">
      <Card className="flex flex-col items-center py-6 sm:py-8">
        <div
          className="relative max-w-full"
          style={{ width: "min(220px, 70vw)", height: "min(220px, 70vw)" }}
        >
          <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--ski-border)" strokeWidth="10" />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--ski-accent)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              style={{ transition: "stroke-dashoffset 1s linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold tabular-nums sm:text-5xl" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
              {mm}:{ss}
            </span>
            <span className="mt-1 text-xs font-bold uppercase tracking-wide" style={{ color: "var(--ski-accent)" }}>
              {phase === "focus" ? "Focus" : "Break"}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <SkiButton onClick={() => setRunning((r) => !r)}>
            {running ? <Pause size={17} /> : <Play size={17} />}
            {running ? "Pause" : "Start"}
          </SkiButton>
          <SkiButton variant="ghost" onClick={reset}>
            <RotateCcw size={16} /> Reset
          </SkiButton>
        </div>
        <p className="mt-3 text-xs font-semibold" style={{ color: "var(--ski-subtext)" }}>
          {sessions} focus session{sessions === 1 ? "" : "s"} completed
        </p>
      </Card>

      <Card>
        <div className="flex gap-2">
          <button
            onClick={() => switchPhase("focus")}
            className="flex-1 rounded-xl px-3 py-2 text-xs font-bold"
            style={phase === "focus" ? { backgroundColor: "var(--ski-accent)", color: "#fff" } : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }}
          >
            Focus 25m
          </button>
          <button
            onClick={() => switchPhase("break")}
            className="flex-1 rounded-xl px-3 py-2 text-xs font-bold"
            style={phase === "break" ? { backgroundColor: "var(--ski-accent)", color: "#fff" } : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }}
          >
            Break 5m
          </button>
        </div>
        <div className="mt-3 flex gap-3">
          <label className="flex-1">
            <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--ski-subtext)" }}>Focus minutes</span>
            <input
              type="number"
              min={1}
              max={120}
              value={focusMin}
              onChange={(e) => {
                const v = Math.max(1, Math.min(120, parseInt(e.target.value) || 25));
                setFocusMin(v);
                if (phase === "focus" && !running) setRemaining(v * 60);
              }}
              className={inputClass}
              style={inputStyle()}
            />
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--ski-subtext)" }}>Break minutes</span>
            <input
              type="number"
              min={1}
              max={60}
              value={breakMin}
              onChange={(e) => {
                const v = Math.max(1, Math.min(60, parseInt(e.target.value) || 5));
                setBreakMin(v);
                if (phase === "break" && !running) setRemaining(v * 60);
              }}
              className={inputClass}
              style={inputStyle()}
            />
          </label>
        </div>
      </Card>

      <Card>
        <div className="mb-1 flex items-center gap-2">
          <Volume2 size={16} style={{ color: "var(--ski-accent)" }} />
          <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)" }}>Alarm sound</h3>
        </div>
        <p className="mb-3 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
          Plays when a focus session or break finishes. Tap one to hear it.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALARM_SOUNDS.map((s) => (
            <button
              key={s.id}
              onClick={() => pickSound(s.id)}
              className="rounded-full px-3 py-1.5 text-[11px] font-bold transition-transform active:scale-95"
              style={
                sound === s.id
                  ? { backgroundColor: "var(--ski-accent)", color: "#fff" }
                  : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
