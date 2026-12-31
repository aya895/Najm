"use client";

import * as React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/class-names";

const SOUND_STORAGE_KEY = "sky.sound.muted.v1";

type SoundContextValue = {
  muted: boolean;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;
  playClick: () => void;
  playQuizComplete: (passed: boolean) => void;
  playBadgeEarned: () => void;
};

const SoundContext = React.createContext<SoundContextValue | null>(null);

function getAudioContext(ref: React.MutableRefObject<AudioContext | null>): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!ref.current) ref.current = new AudioCtx();
    if (ref.current.state === "suspended") void ref.current.resume().catch(() => {});
    return ref.current;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
  endFreq?: number,
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Celestial Web Audio synthesizer: gentle, non-intrusive chimes for clicks, quiz completion,
 * and badge earning. Respects the persisted mute/unmute preference.
 */
export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [muted, setMutedState] = React.useState(false);
  const ctxRef = React.useRef<AudioContext | null>(null);
  const mutedRef = React.useRef(false);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SOUND_STORAGE_KEY);
      if (stored === "true") {
        setMutedState(true);
        mutedRef.current = true;
      }
    } catch {
      // Storage unavailable
    }
  }, []);

  const setMuted = React.useCallback((next: boolean) => {
    setMutedState(next);
    mutedRef.current = next;
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(next));
    } catch {
      // Storage unavailable
    }
  }, []);

  const playClick = React.useCallback(() => {
    if (mutedRef.current) return;
    const ctx = getAudioContext(ctxRef);
    if (!ctx) return;
    playTone(ctx, 560, 0, 0.07, 0.028, "sine", 740);
  }, []);

  const playQuizComplete = React.useCallback((passed: boolean) => {
    if (mutedRef.current) return;
    const ctx = getAudioContext(ctxRef);
    if (!ctx) return;
    if (passed) {
      playTone(ctx, 523.25, 0, 0.24, 0.045, "sine"); // C5
      playTone(ctx, 659.25, 0.09, 0.28, 0.045, "sine"); // E5
      playTone(ctx, 783.99, 0.18, 0.36, 0.05, "triangle"); // G5
      playTone(ctx, 1046.5, 0.28, 0.5, 0.04, "sine"); // C6
    } else {
      playTone(ctx, 392.0, 0, 0.22, 0.038, "sine"); // G4
      playTone(ctx, 329.63, 0.12, 0.32, 0.035, "sine"); // E4
    }
  }, []);

  const playBadgeEarned = React.useCallback(() => {
    if (mutedRef.current) return;
    const ctx = getAudioContext(ctxRef);
    if (!ctx) return;
    playTone(ctx, 659.25, 0, 0.22, 0.042, "triangle"); // E5
    playTone(ctx, 880.0, 0.08, 0.26, 0.042, "sine"); // A5
    playTone(ctx, 1174.66, 0.16, 0.34, 0.04, "sine"); // D6
    playTone(ctx, 1318.51, 0.24, 0.52, 0.036, "sine"); // E6
  }, []);

  const toggleMute = React.useCallback(() => {
    const next = !mutedRef.current;
    setMuted(next);
    if (!next) {
      const ctx = getAudioContext(ctxRef);
      if (ctx) playTone(ctx, 620, 0, 0.1, 0.032, "sine", 820);
    }
  }, [setMuted]);

  // Play a soft subtle click sound on interactive element activation.
  React.useEffect(() => {
    const onPointerClick = (event: MouseEvent) => {
      if (mutedRef.current) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest("button, a[href], [role='button'], [role='switch'], [role='tab']");
      if (!interactive) return;
      if (interactive.hasAttribute("data-sound-toggle")) return;
      if ((interactive as HTMLButtonElement).disabled) return;
      const ctx = getAudioContext(ctxRef);
      if (ctx) playTone(ctx, 560, 0, 0.065, 0.022, "sine", 720);
    };
    window.addEventListener("click", onPointerClick, { passive: true });
    return () => window.removeEventListener("click", onPointerClick);
  }, []);

  const value = React.useMemo<SoundContextValue>(
    () => ({ muted, setMuted, toggleMute, playClick, playQuizComplete, playBadgeEarned }),
    [muted, setMuted, toggleMute, playClick, playQuizComplete, playBadgeEarned],
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

const NOOP_SOUND: SoundContextValue = {
  muted: true,
  setMuted: () => {},
  toggleMute: () => {},
  playClick: () => {},
  playQuizComplete: () => {},
  playBadgeEarned: () => {},
};

export function useSound(): SoundContextValue {
  return React.useContext(SoundContext) ?? NOOP_SOUND;
}

/** Compact mute/unmute icon button usable in the header or settings page. */
export function SoundToggle({
  className,
  showLabel = false,
  size = "icon",
}: {
  className?: string;
  showLabel?: boolean;
  size?: "icon" | "pill";
}) {
  const { muted, toggleMute } = useSound();
  return (
    <button
      type="button"
      onClick={toggleMute}
      data-sound-toggle="true"
      data-testid="sound-toggle"
      aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
      aria-pressed={muted}
      title={muted ? "Sound effects off — click to unmute" : "Sound effects on — click to mute"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-ink-2 transition-colors hover:bg-white/[0.06] hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan",
        size === "icon" ? "size-9" : "min-h-10 px-3.5 text-sm font-medium",
        !muted && "text-cyan bg-cyan/10",
        className,
      )}
    >
      {muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
      {showLabel && <span>{muted ? "Sound off" : "Sound on"}</span>}
    </button>
  );
}
