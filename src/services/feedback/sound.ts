export type FeedbackSoundKind =
  | 'tick'
  | 'complete'
  | 'coin'
  | 'quest'
  | 'levelup'
  | 'harvest'
  | 'shop'
  | 'blessing';

/**
 * Angenehmer Bestätigungs- & Belohnungston via Web Audio API.
 * Standardmässig stumm; spielt nur wenn soundEnabled === true.
 */
export function playSubtleCheckSound(
  enabled: boolean,
  kind: FeedbackSoundKind = 'tick'
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (
      freqStart: number,
      freqEnd: number | null,
      delay: number,
      duration: number,
      type: OscillatorType = 'sine',
      volume = 0.045
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + duration * 0.7);
      }
      gain.gain.setValueAtTime(volume, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.01);
    };

    if (kind === 'coin') {
      playTone(987.77, null, 0, 0.08, 'triangle', 0.045); // B5
      playTone(1318.51, null, 0.065, 0.16, 'triangle', 0.05); // E6
    } else if (kind === 'harvest') {
      playTone(659.25, null, 0, 0.09, 'triangle', 0.045); // E5
      playTone(783.99, null, 0.07, 0.09, 'triangle', 0.045); // G5
      playTone(1046.5, null, 0.14, 0.22, 'triangle', 0.05); // C6
    } else if (kind === 'quest') {
      playTone(523.25, null, 0, 0.09, 'sine', 0.05); // C5
      playTone(659.25, null, 0.08, 0.09, 'sine', 0.05); // E5
      playTone(783.99, null, 0.16, 0.12, 'sine', 0.05); // G5
      playTone(1046.5, null, 0.25, 0.28, 'triangle', 0.055); // C6
    } else if (kind === 'levelup') {
      playTone(523.25, null, 0, 0.1, 'triangle', 0.05);
      playTone(659.25, null, 0.09, 0.1, 'triangle', 0.05);
      playTone(783.99, null, 0.18, 0.1, 'triangle', 0.055);
      playTone(1046.5, null, 0.27, 0.14, 'triangle', 0.06);
      playTone(1318.51, null, 0.38, 0.32, 'triangle', 0.06);
    } else if (kind === 'shop') {
      playTone(783.99, null, 0, 0.09, 'sine', 0.045);
      playTone(1046.5, null, 0.08, 0.18, 'triangle', 0.05);
    } else if (kind === 'blessing') {
      playTone(440, null, 0, 0.22, 'sine', 0.04); // A4
      playTone(554.37, null, 0.12, 0.24, 'sine', 0.04); // C#5
      playTone(659.25, null, 0.24, 0.34, 'sine', 0.045); // E5
    } else if (kind === 'complete') {
      playTone(523.25, 659.25, 0, 0.22, 'sine', 0.05);
    } else {
      playTone(587.33, null, 0, 0.09, 'sine', 0.035);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Audio-Fehler still ignorieren
  }
}
