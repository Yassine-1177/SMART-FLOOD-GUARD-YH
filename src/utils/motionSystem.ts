import { SceneId, SCENES } from '../data/projectData';

export type TransitionKind = 'iris' | 'ribbon' | 'dive' | 'grid' | 'morph' | 'fade';
export type TransitionDirection = 'forward' | 'backward';

export interface SceneTransitionSpec {
  kind: TransitionKind;
  veilDurationMs: number;
  switchDelayMs: number;
  unlockDelayMs: number;
  /** RGB hex accent used for the directional particle morph stream */
  particleHex: number;
  /** Camera dolly impulse direction during transition */
  cameraImpulseZ: number;
}

export interface SceneAtmosphereMood {
  bgHex: number;
  fogNear: number;
  fogFar: number;
  keyColorHex: number;
  keyIntensity: number;
  hemiColorHex: number;
  hemiIntensity: number;
  fillColorHex: number;
  fillIntensity: number;
  rimColorHex: number;
  rimIntensity: number;
  exposure: number;
  floorColorHex: number;
  floorRoughness: number;
  floorMetalness: number;
  plinthColorHex: number;
  plinthRingHex: number;
}

/** Shared cinema-grade easing constants (CSS + JS) */
export const MOTION_EASE = {
  expoOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  cinemaInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  mechanicalOut: 'cubic-bezier(0.19, 1, 0.22, 1)',
  springSoft: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;

export const MOTION_DURATION_MS = {
  micro: 260,
  element: 460,
  cinematic: 880,
  fanFold: 540,
} as const;

/** Determine chronological direction between two scenes for directional transitions */
export function getTransitionDirection(from: SceneId, to: SceneId): TransitionDirection {
  const fromIdx = SCENES.findIndex((s) => s.id === from);
  const toIdx = SCENES.findIndex((s) => s.id === to);
  if (fromIdx === -1 || toIdx === -1) return 'forward';
  return toIdx >= fromIdx ? 'forward' : 'backward';
}

/**
 * Tailored cinematic transition choreography for every scene pair.
 * Inspired by the 4 video references:
 * - Video C: smooth macro depth-dive & wide architectural pullbacks
 * - Video B: luminous diagonal light sweeps
 * - Video D: continuous directional particle morph stream
 * - Video E: environmental mood morphing around the stationary product
 */
export function getTransitionSpec(from: SceneId, to: SceneId): SceneTransitionSpec {
  // Seamless zoom transition between Scene 8 (Wiring) and Scene 9 (Arduino)
  if (
    (from === 'wiring' && to === 'arduino') ||
    (from === 'arduino' && to === 'wiring')
  ) {
    return {
      kind: 'fade',
      veilDurationMs: 280,
      switchDelayMs: 60,
      unlockDelayMs: 420,
      particleHex: 0x00cfe8,
      cameraImpulseZ: to === 'wiring' ? -1.4 : 1.4,
    };
  }

  // Opening / Closing sculptural ribbon sweep
  if (to === 'intro' || to === 'conclusion') {
    return {
      kind: 'ribbon',
      veilDurationMs: 520,
      switchDelayMs: 260,
      unlockDelayMs: 740,
      particleHex: to === 'conclusion' ? 0x6bddf7 : 0x48a9ff,
      cameraImpulseZ: to === 'conclusion' ? 1.8 : -0.9,
    };
  }

  // Problem -> Solution narrative water-dive bridge (amber risk -> cyan engineering)
  if (from === 'problematique' && to === 'solution') {
    return {
      kind: 'dive',
      veilDurationMs: 620,
      switchDelayMs: 360,
      unlockDelayMs: 880,
      particleHex: 0x00cfe8,
      cameraImpulseZ: -2.2,
    };
  }

  // Entering Interactive Lab (Digital Twin Blueprint Grid)
  if (to === 'lab') {
    return {
      kind: 'grid',
      veilDurationMs: 540,
      switchDelayMs: 280,
      unlockDelayMs: 760,
      particleHex: 0x00cfe8,
      cameraImpulseZ: -1.1,
    };
  }

  // Water-driven scenes (Simulation & Alerts)
  if (to === 'simulation' || to === 'alerts') {
    return {
      kind: 'dive',
      veilDurationMs: 540,
      switchDelayMs: 280,
      unlockDelayMs: 740,
      particleHex: to === 'alerts' ? 0xff9d42 : 0x38bdf8,
      cameraImpulseZ: to === 'alerts' ? -1.4 : -0.9,
    };
  }

  // Spatial gallery & exploded engineering iris transitions
  if (
    to === 'problematique' ||
    to === 'solution' ||
    to === 'showcase' ||
    to === 'explore' ||
    to === 'exploded'
  ) {
    return {
      kind: to === 'exploded' ? 'morph' : 'iris',
      veilDurationMs: 500,
      switchDelayMs: 250,
      unlockDelayMs: 720,
      particleHex: to === 'problematique' ? 0xff9d42 : to === 'exploded' ? 0x38d9ff : 0x48a9ff,
      cameraImpulseZ: to === 'exploded' ? 1.6 : -1.0,
    };
  }

  // Default flowing particle morph
  return {
    kind: 'morph',
    veilDurationMs: 460,
    switchDelayMs: 220,
    unlockDelayMs: 660,
    particleHex: 0x48a9ff,
    cameraImpulseZ: -0.6,
  };
}

/**
 * Environmental mood palette morphing smoothly around the stationary Smart Flood Guard.
 * Zero hard snaps — every light, fog, floor and rim interpolates via exponential damping.
 */
export function getSceneAtmosphereMood(
  sceneId: SceneId,
  alertLevel: 'normal' | 'alert' | 'danger'
): SceneAtmosphereMood {
  if (sceneId === 'intro') {
    return {
      bgHex: 0x061221,
      fogNear: 16,
      fogFar: 40,
      keyColorHex: 0xfffaf2,
      keyIntensity: 1.85,
      hemiColorHex: 0x265985,
      hemiIntensity: 0.64,
      fillColorHex: 0x48a9ff,
      fillIntensity: 0.52,
      rimColorHex: 0x00cfe8,
      rimIntensity: 2.05,
      exposure: 1.05,
      floorColorHex: 0x8fb8dc,
      floorRoughness: 0.44,
      floorMetalness: 0.36,
      plinthColorHex: 0x0c2036,
      plinthRingHex: 0x00cfe8,
    };
  }

  if (sceneId === 'problematique') {
    return {
      bgHex: 0x0d1624,
      fogNear: 15,
      fogFar: 38,
      keyColorHex: 0xffebd6,
      keyIntensity: 1.72,
      hemiColorHex: 0x2c4b6e,
      hemiIntensity: 0.58,
      fillColorHex: 0xff9d42,
      fillIntensity: 0.38,
      rimColorHex: 0xff9d42,
      rimIntensity: 1.85,
      exposure: 1.04,
      floorColorHex: 0x8da4ba,
      floorRoughness: 0.48,
      floorMetalness: 0.3,
      plinthColorHex: 0x1a1c28,
      plinthRingHex: 0xff9d42,
    };
  }

  if (sceneId === 'solution') {
    return {
      bgHex: 0x081e36,
      fogNear: 17,
      fogFar: 42,
      keyColorHex: 0xf7fbff,
      keyIntensity: 2.08,
      hemiColorHex: 0x5fb4ff,
      hemiIntensity: 0.78,
      fillColorHex: 0x48a9ff,
      fillIntensity: 0.74,
      rimColorHex: 0x00cfe8,
      rimIntensity: 2.35,
      exposure: 1.08,
      floorColorHex: 0xc2e0f8,
      floorRoughness: 0.4,
      floorMetalness: 0.4,
      plinthColorHex: 0x0d2640,
      plinthRingHex: 0x00cfe8,
    };
  }

  if (sceneId === 'alerts') {
    const isDanger = alertLevel === 'danger';
    const isAlert = alertLevel === 'alert';
    return {
      bgHex: isDanger ? 0x1b0b12 : isAlert ? 0x1a120b : 0x071d1a,
      fogNear: 16,
      fogFar: 40,
      keyColorHex: 0xfff8f2,
      keyIntensity: 1.92,
      hemiColorHex: isDanger ? 0x6b2832 : isAlert ? 0x6e4a28 : 0x2a6d5e,
      hemiIntensity: 0.68,
      fillColorHex: isDanger ? 0xf04444 : isAlert ? 0xff9d42 : 0x22c55e,
      fillIntensity: 0.54,
      rimColorHex: isDanger ? 0xf04444 : isAlert ? 0xff9d42 : 0x22c55e,
      rimIntensity: 2.15,
      exposure: 1.06,
      floorColorHex: isDanger ? 0xd4b5ba : isAlert ? 0xdccbb6 : 0xb5d6cb,
      floorRoughness: 0.44,
      floorMetalness: 0.36,
      plinthColorHex: 0x0f1f30,
      plinthRingHex: isDanger ? 0xf04444 : isAlert ? 0xff9d42 : 0x22c55e,
    };
  }

  if (sceneId === 'showcase') {
    return {
      bgHex: 0x091d33,
      fogNear: 18,
      fogFar: 44,
      keyColorHex: 0xfffaf2,
      keyIntensity: 2.28,
      hemiColorHex: 0x7bc2ff,
      hemiIntensity: 0.88,
      fillColorHex: 0x48a9ff,
      fillIntensity: 0.82,
      rimColorHex: 0x00cfe8,
      rimIntensity: 2.55,
      exposure: 1.09,
      floorColorHex: 0xdbeeff,
      floorRoughness: 0.36,
      floorMetalness: 0.44,
      plinthColorHex: 0x102841,
      plinthRingHex: 0x00cfe8,
    };
  }

  if (sceneId === 'exploded') {
    return {
      bgHex: 0x07182b,
      fogNear: 18,
      fogFar: 46,
      keyColorHex: 0xf4faff,
      keyIntensity: 2.1,
      hemiColorHex: 0x4ea8f5,
      hemiIntensity: 0.78,
      fillColorHex: 0x38d9ff,
      fillIntensity: 0.72,
      rimColorHex: 0x00cfe8,
      rimIntensity: 2.35,
      exposure: 1.08,
      floorColorHex: 0xb7d5ee,
      floorRoughness: 0.42,
      floorMetalness: 0.38,
      plinthColorHex: 0x0b1f35,
      plinthRingHex: 0x38d9ff,
    };
  }

  if (sceneId === 'simulation' || sceneId === 'lab') {
    // Video E signature mood shift: the entire digital twin environment responds to flood severity!
    const isDanger = alertLevel === 'danger';
    const isAlert = alertLevel === 'alert';
    return {
      bgHex: isDanger ? 0x15111e : isAlert ? 0x091d28 : 0x052530,
      fogNear: 16,
      fogFar: 42,
      keyColorHex: isDanger ? 0xfff0eb : 0xf4fbff,
      keyIntensity: isDanger ? 2.12 : 2.02,
      hemiColorHex: isDanger ? 0x5d2e42 : isAlert ? 0x486e82 : 0x4fa6c8,
      hemiIntensity: 0.76,
      fillColorHex: isDanger ? 0xf04444 : isAlert ? 0xff9d42 : 0x38bdf8,
      fillIntensity: isDanger ? 0.62 : isAlert ? 0.56 : 0.64,
      rimColorHex: isDanger ? 0xf04444 : isAlert ? 0xff9d42 : 0x00cfe8,
      rimIntensity: isDanger ? 2.45 : isAlert ? 2.2 : 2.25,
      exposure: 1.09,
      floorColorHex: isDanger ? 0xcab8c4 : isAlert ? 0xc9d2d8 : 0xb2d8ea,
      floorRoughness: 0.38,
      floorMetalness: 0.42,
      plinthColorHex: 0x0c2036,
      plinthRingHex: isDanger ? 0xf04444 : isAlert ? 0xff9d42 : 0x00cfe8,
    };
  }

  if (sceneId === 'conclusion') {
    return {
      bgHex: 0x071728,
      fogNear: 19,
      fogFar: 48,
      keyColorHex: 0xfffaf2,
      keyIntensity: 2.15,
      hemiColorHex: 0x62b7ff,
      hemiIntensity: 0.82,
      fillColorHex: 0x48a9ff,
      fillIntensity: 0.74,
      rimColorHex: 0x00cfe8,
      rimIntensity: 2.4,
      exposure: 1.08,
      floorColorHex: 0xcde5fa,
      floorRoughness: 0.4,
      floorMetalness: 0.4,
      plinthColorHex: 0x0e253e,
      plinthRingHex: 0x00cfe8,
    };
  }

  // Explore, Wiring, Arduino
  return {
    bgHex: 0x071525,
    fogNear: 18,
    fogFar: 44,
    keyColorHex: 0xf7fbff,
    keyIntensity: 1.98,
    hemiColorHex: 0x52a8f2,
    hemiIntensity: 0.72,
    fillColorHex: 0x48a9ff,
    fillIntensity: 0.68,
    rimColorHex: 0x00cfe8,
    rimIntensity: 2.2,
    exposure: 1.06,
    floorColorHex: 0xb2d4f0,
    floorRoughness: 0.44,
    floorMetalness: 0.36,
    plinthColorHex: 0x0c2036,
    plinthRingHex: 0x48a9ff,
  };
}

/** Rolling frame-time stats calculator for real FPS measurement (zero allocations) */
export interface PerfSnapshot {
  samples: number;
  avgFrameMs: number;
  p95FrameMs: number;
  avgFps: number;
  minFps: number;
  maxFrameMs: number;
  dpr: number;
  isSoftwareGl: boolean;
}

export class FrameTimeMonitor {
  private buf: Float32Array;
  private idx = 0;
  private count = 0;
  private sortedScratch: Float32Array;

  constructor(private readonly capacity = 120) {
    this.buf = new Float32Array(capacity);
    this.sortedScratch = new Float32Array(capacity);
  }

  record(frameMs: number): void {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return;
    this.buf[this.idx] = Math.min(250, frameMs);
    this.idx = (this.idx + 1) % this.capacity;
    if (this.count < this.capacity) this.count += 1;
  }

  snapshot(dpr: number, isSoftwareGl: boolean): PerfSnapshot {
    if (this.count === 0) {
      return {
        samples: 0,
        avgFrameMs: 0,
        p95FrameMs: 0,
        avgFps: 0,
        minFps: 0,
        maxFrameMs: 0,
        dpr,
        isSoftwareGl,
      };
    }
    let sum = 0;
    let maxMs = 0;
    for (let i = 0; i < this.count; i++) {
      const v = this.buf[i];
      sum += v;
      if (v > maxMs) maxMs = v;
      this.sortedScratch[i] = v;
    }
    const slice = this.sortedScratch.subarray(0, this.count);
    slice.sort();
    const p95Idx = Math.min(this.count - 1, Math.floor(this.count * 0.95));
    const avgMs = sum / this.count;
    return {
      samples: this.count,
      avgFrameMs: Number(avgMs.toFixed(2)),
      p95FrameMs: Number(slice[p95Idx].toFixed(2)),
      avgFps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
      minFps: Number((1000 / Math.max(1, maxMs)).toFixed(1)),
      maxFrameMs: Number(maxMs.toFixed(2)),
      dpr,
      isSoftwareGl,
    };
  }

  reset(): void {
    this.idx = 0;
    this.count = 0;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
