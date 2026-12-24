import React from 'react';
import { SceneId } from '../data/projectData';
import { TransitionDirection, TransitionKind } from '../utils/motionSystem';

export type { TransitionKind, TransitionDirection };

interface SceneTransitionLayerProps {
  active: boolean;
  kind: TransitionKind;
  direction?: TransitionDirection;
  targetScene: SceneId | null;
}

/**
 * Cinema-grade direction-aware optical transition overlays synchronized with
 * the 3D directional particle morph stream and camera dolly choreography.
 * Zero backdrop-filter usage so 60 FPS stays locked over WebGL.
 */
export const SceneTransitionLayer: React.FC<SceneTransitionLayerProps> = ({
  active,
  kind,
  direction = 'forward',
  targetScene,
}) => {
  const isWarm = targetScene === 'problematique' || targetScene === 'alerts';
  const accent = isWarm ? '#FF9D42' : '#00CFE8';
  const dirSign = direction === 'forward' ? 1 : -1;
  const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';

  if (kind === 'grid') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{ opacity: active ? 1 : 0 }}
      >
        <div
          className="sfg-blueprint-grid absolute inset-0 transition-transform duration-700"
          style={{
            backgroundColor: 'rgba(5, 16, 29, 0.78)',
            transform: active ? 'scale(1)' : 'scale(1.06)',
            transitionTimingFunction: ease,
          }}
        />
        <div
          className="absolute inset-y-0 w-px transition-all duration-700"
          style={{
            left: active ? '50%' : dirSign > 0 ? '4%' : '96%',
            background:
              'linear-gradient(180deg, transparent 5%, rgba(0,207,232,0.92) 50%, transparent 95%)',
            boxShadow: '0 0 26px rgba(0,207,232,0.55)',
            transitionTimingFunction: ease,
          }}
        />
        <div
          className="absolute inset-x-0 h-px transition-all duration-700"
          style={{
            top: active ? '48%' : '90%',
            background:
              'linear-gradient(90deg, transparent 8%, rgba(72,169,255,0.82) 50%, transparent 92%)',
            transitionTimingFunction: ease,
          }}
        />
      </div>
    );
  }

  if (kind === 'morph') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{ opacity: active ? 1 : 0 }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(16,43,70,0.46) 0%, rgba(7,21,37,0.82) 100%)',
          }}
        />
        {/* Video-B/D inspired luminous horizontal light-sweep */}
        <div
          className="absolute inset-y-0 w-[44vw] transition-transform duration-700"
          style={{
            transform: active
              ? `translate3d(${dirSign > 0 ? '18vw' : '38vw'}, 0, 0) skewX(-14deg)`
              : `translate3d(${dirSign > 0 ? '-52vw' : '112vw'}, 0, 0) skewX(-14deg)`,
            background: `linear-gradient(90deg, transparent 0%, ${accent}22 36%, ${accent}66 50%, rgba(72,169,255,0.28) 66%, transparent 100%)`,
            transitionTimingFunction: ease,
          }}
        />
      </div>
    );
  }

  if (kind === 'iris') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{ opacity: active ? 1 : 0 }}
      >
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: active ? 0.88 : 0,
            background: isWarm
              ? 'radial-gradient(circle at 50% 50%, rgba(255,157,66,0.14) 0%, rgba(7,21,37,0.78) 54%, rgba(4,12,24,0.92) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(0,207,232,0.16) 0%, rgba(16,43,70,0.76) 54%, rgba(7,21,37,0.92) 100%)',
          }}
        />
        {/* Video-C inspired concentric depth-portal aperture */}
        <div
          className="absolute left-1/2 top-1/2 h-[62vmax] w-[62vmax] -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-700"
          style={{
            borderColor: `${accent}60`,
            borderStyle: 'dashed',
            borderWidth: '1.5px',
            transform: active
              ? `translate(-50%, -50%) scale(1.06) rotate(${24 * dirSign}deg)`
              : `translate(-50%, -50%) scale(0.28) rotate(${-40 * dirSign}deg)`,
            transitionTimingFunction: ease,
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[38vmax] w-[38vmax] -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-700"
          style={{
            borderColor: `${accent}90`,
            borderWidth: '1px',
            transform: active
              ? `translate(-50%, -50%) scale(1) rotate(${-32 * dirSign}deg)`
              : `translate(-50%, -50%) scale(0.18) rotate(${48 * dirSign}deg)`,
            transitionTimingFunction: ease,
          }}
        />
      </div>
    );
  }

  if (kind === 'ribbon') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{ opacity: active ? 1 : 0 }}
      >
        <div
          className="absolute -inset-y-14 w-[145%] transition-transform duration-700"
          style={{
            transform: active
              ? `translate3d(${dirSign > 0 ? '-14%' : '-28%'}, 0, 0) skewX(${-16 * dirSign}deg)`
              : `translate3d(${dirSign > 0 ? '-118%' : '98%'}, 0, 0) skewX(${-16 * dirSign}deg)`,
            transitionTimingFunction: ease,
            background:
              'linear-gradient(90deg, transparent 0%, rgba(72,169,255,0.24) 24%, rgba(0,207,232,0.48) 48%, rgba(16,43,70,0.68) 64%, rgba(7,21,37,0.92) 84%, rgba(7,21,37,0.96) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 transition-opacity duration-500"
          style={{
            opacity: active ? 0.78 : 0,
            background:
              'linear-gradient(90deg, transparent 8%, rgba(72,169,255,0.92) 50%, transparent 92%)',
          }}
        />
      </div>
    );
  }

  if (kind === 'dive') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{
          opacity: active ? 0.86 : 0,
          background: isWarm
            ? 'linear-gradient(180deg, rgba(255,157,66,0.18) 0%, rgba(28,16,18,0.88) 46%, rgba(7,21,37,0.96) 100%)'
            : 'linear-gradient(180deg, rgba(0,207,232,0.24) 0%, rgba(16,43,70,0.88) 46%, rgba(7,21,37,0.96) 100%)',
        }}
      >
        <div
          className="absolute inset-x-0 h-28 transition-transform duration-700"
          style={{
            transform: active
              ? 'translate3d(0, 58vh, 0)'
              : dirSign > 0
              ? 'translate3d(0, -18vh, 0)'
              : 'translate3d(0, 118vh, 0)',
            background: isWarm
              ? 'linear-gradient(180deg, transparent, rgba(255,157,66,0.42), transparent)'
              : 'linear-gradient(180deg, transparent, rgba(72,169,255,0.46), transparent)',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300"
      style={{
        opacity: active ? 0.45 : 0,
        background:
          'radial-gradient(circle at 50% 48%, rgba(16,43,70,0.48) 0%, rgba(7,21,37,0.86) 100%)',
      }}
    />
  );
};
