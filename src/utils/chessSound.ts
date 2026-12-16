import { useEffect, useState } from 'react';

export type ChessSoundType = 'move' | 'capture' | 'check' | 'castle' | 'gameEnd';
export type ChessHapticKind = 'capture' | 'check' | 'success';

export interface MoveSoundInput {
  san?: string | null;
  isCapture?: boolean;
  isCheck?: boolean;
  isCastle?: boolean;
  isGameOver?: boolean;
}

const SOUND_MUTE_STORAGE_KEY = 'chessmind_sound_muted';

// Lightweight public-domain Lichess standard wood audio pack via jsDelivr CDN.
// If blocked or offline in sandboxed iframes, playback seamlessly falls back to
// our realistic acoustic filtered wooden knock synthesizer below (zero harsh beeps).
const LICHESS_WOOD_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/lichess-org/lila@master/public/sound/standard';

const CDN_SAMPLE_URLS: Partial<Record<ChessSoundType, string>> = {
  move: `${LICHESS_WOOD_CDN_BASE}/Move.mp3`,
  capture: `${LICHESS_WOOD_CDN_BASE}/Capture.mp3`,
  gameEnd: `${LICHESS_WOOD_CDN_BASE}/GenericNotify.mp3`,
};

/**
 * Pure move sound classifier so audio selection is deterministic and unit-testable.
 * Priority: gameEnd > check > castle > capture > move.
 */
export function classifyMoveSoundType(input: MoveSoundInput): ChessSoundType {
  const san = (input.san || '').trim();
  const isCheckmateSan = san.endsWith('#');
  const isCheckSan = !isCheckmateSan && san.endsWith('+');
  const isCastleSan = san.startsWith('O-O') || san.startsWith('0-0');
  const isCaptureSan = san.includes('x');

  if (input.isGameOver || isCheckmateSan) {
    return 'gameEnd';
  }
  if (input.isCheck || isCheckSan) {
    return 'check';
  }
  if (input.isCastle || isCastleSan) {
    return 'castle';
  }
  if (input.isCapture || isCaptureSan) {
    return 'capture';
  }
  return 'move';
}

// Shared reactive mute state across all mounted components
let cachedMutedState: boolean | null = null;
const muteSubscribers = new Set<(muted: boolean) => void>();

function readMutedFromStorage(): boolean {
  if (cachedMutedState !== null) return cachedMutedState;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      cachedMutedState = window.localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === '1';
      return cachedMutedState;
    }
  } catch {
    // ignore storage errors
  }
  cachedMutedState = false;
  return false;
}

export function isChessSoundMuted(): boolean {
  return readMutedFromStorage();
}

export function setChessSoundMuted(muted: boolean): void {
  cachedMutedState = muted;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SOUND_MUTE_STORAGE_KEY, muted ? '1' : '0');
    }
  } catch {
    // ignore storage errors
  }
  for (const listener of muteSubscribers) {
    listener(muted);
  }
}

export function toggleChessSoundMuted(): boolean {
  const next = !readMutedFromStorage();
  setChessSoundMuted(next);
  return next;
}

export function useChessSoundMute(): [boolean, () => void] {
  const [muted, setMuted] = useState<boolean>(() => readMutedFromStorage());

  useEffect(() => {
    const onUpdate = (val: boolean) => setMuted(val);
    muteSubscribers.add(onUpdate);
    return () => {
      muteSubscribers.delete(onUpdate);
    };
  }, []);

  return [muted, () => toggleChessSoundMuted()];
}

// Subtle, feature-detected mobile haptic feedback (respects Sound toggle; silent no-op where unsupported)
export function triggerChessHaptic(kind: ChessHapticKind): void {
  if (readMutedFromStorage()) return;
  try {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.vibrate !== 'function'
    ) {
      return;
    }
    if (kind === 'capture') {
      navigator.vibrate(10);
    } else if (kind === 'check') {
      navigator.vibrate([10, 24, 12]);
    } else if (kind === 'success') {
      navigator.vibrate([8, 22, 10]);
    }
  } catch {
    // Silent no-op if blocked or unsupported
  }
}

// Lazy singleton Web Audio context, acoustic noise buffer, & CDN sample cache
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastPlayedTimestamp = 0;
let preloadInitiated = false;
const decodedSamples = new Map<ChessSoundType, AudioBuffer>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Autoplay policies may block resume before a gesture; silently ignore
    });
  }
  return audioCtx;
}

function preloadWoodSamplesOnce(ctx: AudioContext): void {
  if (preloadInitiated || typeof fetch !== 'function') return;
  preloadInitiated = true;

  const entries = Object.entries(CDN_SAMPLE_URLS) as Array<[ChessSoundType, string]>;
  for (const [key, url] of entries) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller
      ? window.setTimeout(() => controller.abort(), 3500)
      : undefined;

    fetch(url, { mode: 'cors', signal: controller?.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        decodedSamples.set(key, decoded);
      })
      .catch(() => {
        // Blocked or offline in sandboxed iframe — acoustic wooden knock fallback handles playback
      })
      .finally(() => {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      });
  }
}

function playDecodedSample(
  ctx: AudioContext,
  buffer: AudioBuffer,
  startTime: number,
  gainAmount: number = 0.65,
  playbackRate: number = 1
): void {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.setValueAtTime(playbackRate, startTime);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainAmount, startTime);
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start(startTime);
}

function getWoodNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.06);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Exponentially decaying micro-transient mimicking hardwood contact
    const env = Math.exp(-i / (length * 0.18));
    data[i] = (Math.random() * 2 - 1) * env;
  }
  noiseBuffer = buffer;
  return buffer;
}

/**
 * Synthesizes a realistic acoustic wooden piece knock (25–45ms filtered noise transient
 * + warm low woody resonance around 170–260Hz, with zero harsh pure-tone synth beep).
 */
function scheduleAcousticWoodKnock(
  ctx: AudioContext,
  startTime: number,
  opts: {
    bodyFreq: number;
    bodyEndFreq: number;
    bodyGain: number;
    bodyDuration: number;
    transientGain: number;
    bandFreq: number;
    lowpassFreq: number;
    transientDuration: number;
  }
): void {
  // 1) Short low-pass + band-pass filtered wooden contact transient (25–45ms)
  const noise = ctx.createBufferSource();
  noise.buffer = getWoodNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(opts.bandFreq, startTime);
  bandpass.Q.setValueAtTime(1.4, startTime);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(opts.lowpassFreq, startTime);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, startTime);
  nGain.gain.linearRampToValueAtTime(opts.transientGain, startTime + 0.002);
  nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + opts.transientDuration);

  noise.connect(bandpass);
  bandpass.connect(lowpass);
  lowpass.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(startTime);
  noise.stop(startTime + opts.transientDuration + 0.01);

  // 2) Subtle low woody board-body resonance (170–260Hz) filtered warm
  const bodyOsc = ctx.createOscillator();
  bodyOsc.type = 'sine';
  bodyOsc.frequency.setValueAtTime(opts.bodyFreq, startTime);
  bodyOsc.frequency.exponentialRampToValueAtTime(
    Math.max(70, opts.bodyEndFreq),
    startTime + opts.bodyDuration
  );

  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(420, startTime);

  const bGain = ctx.createGain();
  bGain.gain.setValueAtTime(0.0001, startTime);
  bGain.gain.linearRampToValueAtTime(opts.bodyGain, startTime + 0.003);
  bGain.gain.exponentialRampToValueAtTime(0.0001, startTime + opts.bodyDuration);

  bodyOsc.connect(bodyFilter);
  bodyFilter.connect(bGain);
  bGain.connect(ctx.destination);
  bodyOsc.start(startTime);
  bodyOsc.stop(startTime + opts.bodyDuration + 0.012);
}

/**
 * Plays realistic wooden chess sound effects (preloaded Lichess wood pack when available,
 * with a warm acoustic filtered wooden knock Web Audio fallback).
 */
export function playChessSound(
  type: ChessSoundType,
  options?: { minIntervalMs?: number }
): void {
  if (readMutedFromStorage()) return;

  const nowMs = Date.now();
  const minInterval = options?.minIntervalMs ?? 30;
  if (nowMs - lastPlayedTimestamp < minInterval) return;
  lastPlayedTimestamp = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return;

  // Kick off background non-blocking preload of wooden samples on first user interaction
  preloadWoodSamplesOnce(ctx);

  try {
    const t = ctx.currentTime + 0.002;
    const moveSample = decodedSamples.get('move');
    const captureSample = decodedSamples.get('capture');
    const endSample = decodedSamples.get('gameEnd');

    switch (type) {
      case 'move':
        if (moveSample) {
          playDecodedSample(ctx, moveSample, t, 0.62, 1.0);
        } else {
          scheduleAcousticWoodKnock(ctx, t, {
            bodyFreq: 205,
            bodyEndFreq: 120,
            bodyGain: 0.16,
            bodyDuration: 0.042,
            transientGain: 0.22,
            bandFreq: 780,
            lowpassFreq: 1750,
            transientDuration: 0.032,
          });
        }
        break;

      case 'capture':
        if (captureSample) {
          playDecodedSample(ctx, captureSample, t, 0.72, 1.0);
        } else {
          // Deeper, firmer wooden thud + secondary wood piece displacement
          scheduleAcousticWoodKnock(ctx, t, {
            bodyFreq: 180,
            bodyEndFreq: 95,
            bodyGain: 0.24,
            bodyDuration: 0.052,
            transientGain: 0.32,
            bandFreq: 1050,
            lowpassFreq: 2200,
            transientDuration: 0.042,
          });
          scheduleAcousticWoodKnock(ctx, t + 0.018, {
            bodyFreq: 155,
            bodyEndFreq: 85,
            bodyGain: 0.13,
            bodyDuration: 0.038,
            transientGain: 0.15,
            bandFreq: 680,
            lowpassFreq: 1400,
            transientDuration: 0.028,
          });
        }
        break;

      case 'castle':
        if (moveSample) {
          playDecodedSample(ctx, moveSample, t, 0.56, 1.04);
          playDecodedSample(ctx, moveSample, t + 0.082, 0.64, 0.94);
        } else {
          // Distinct crisp double-tap (King then Rook)
          scheduleAcousticWoodKnock(ctx, t, {
            bodyFreq: 225,
            bodyEndFreq: 135,
            bodyGain: 0.16,
            bodyDuration: 0.036,
            transientGain: 0.22,
            bandFreq: 880,
            lowpassFreq: 1950,
            transientDuration: 0.028,
          });
          scheduleAcousticWoodKnock(ctx, t + 0.082, {
            bodyFreq: 190,
            bodyEndFreq: 110,
            bodyGain: 0.19,
            bodyDuration: 0.044,
            transientGain: 0.24,
            bandFreq: 740,
            lowpassFreq: 1650,
            transientDuration: 0.034,
          });
        }
        break;

      case 'check':
        if (captureSample) {
          playDecodedSample(ctx, captureSample, t, 0.65, 1.12);
          scheduleAcousticWoodKnock(ctx, t + 0.026, {
            bodyFreq: 255,
            bodyEndFreq: 175,
            bodyGain: 0.14,
            bodyDuration: 0.045,
            transientGain: 0.22,
            bandFreq: 1350,
            lowpassFreq: 2600,
            transientDuration: 0.032,
          });
        } else {
          // Crisp woody accent without harsh electronic oscillator beeps
          scheduleAcousticWoodKnock(ctx, t, {
            bodyFreq: 220,
            bodyEndFreq: 130,
            bodyGain: 0.18,
            bodyDuration: 0.04,
            transientGain: 0.26,
            bandFreq: 980,
            lowpassFreq: 2200,
            transientDuration: 0.034,
          });
          scheduleAcousticWoodKnock(ctx, t + 0.028, {
            bodyFreq: 260,
            bodyEndFreq: 185,
            bodyGain: 0.16,
            bodyDuration: 0.046,
            transientGain: 0.24,
            bandFreq: 1420,
            lowpassFreq: 2800,
            transientDuration: 0.03,
          });
        }
        break;

      case 'gameEnd':
        if (endSample) {
          playDecodedSample(ctx, endSample, t, 0.55, 1.0);
        } else {
          // Warm damped two-knock woody cadence
          scheduleAcousticWoodKnock(ctx, t, {
            bodyFreq: 195,
            bodyEndFreq: 115,
            bodyGain: 0.18,
            bodyDuration: 0.046,
            transientGain: 0.22,
            bandFreq: 820,
            lowpassFreq: 1700,
            transientDuration: 0.034,
          });
          scheduleAcousticWoodKnock(ctx, t + 0.11, {
            bodyFreq: 245,
            bodyEndFreq: 165,
            bodyGain: 0.17,
            bodyDuration: 0.055,
            transientGain: 0.18,
            bandFreq: 980,
            lowpassFreq: 1950,
            transientDuration: 0.036,
          });
        }
        break;
    }
  } catch {
    // Safely swallow any browser audio device restriction
  }
}

export function playChessMoveSound(
  input: MoveSoundInput,
  options?: { minIntervalMs?: number; triggerHaptic?: boolean }
): ChessSoundType {
  const soundType = classifyMoveSoundType(input);
  playChessSound(soundType, options);
  if (options?.triggerHaptic) {
    if (soundType === 'check' || soundType === 'gameEnd') {
      triggerChessHaptic('check');
    } else if (soundType === 'capture') {
      triggerChessHaptic('capture');
    }
  }
  return soundType;
}

/**
 * Subtle warm wooden completion cadence when batch analysis finishes (respects global mute setting).
 */
export function playBatchCompleteChime(): void {
  if (readMutedFromStorage()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    scheduleAcousticWoodKnock(ctx, t, {
      bodyFreq: 210,
      bodyEndFreq: 150,
      bodyGain: 0.13,
      bodyDuration: 0.042,
      transientGain: 0.14,
      bandFreq: 860,
      lowpassFreq: 1700,
      transientDuration: 0.028,
    });
    scheduleAcousticWoodKnock(ctx, t + 0.11, {
      bodyFreq: 255,
      bodyEndFreq: 190,
      bodyGain: 0.15,
      bodyDuration: 0.05,
      transientGain: 0.16,
      bandFreq: 1080,
      lowpassFreq: 2100,
      transientDuration: 0.03,
    });
  } catch {
    // Safely swallow any browser audio device restriction
  }
}
