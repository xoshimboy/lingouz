import React, { useEffect, useRef } from 'react';
import { getSnowParticleCount } from '../../lib/winter';
import type { SnowIntensity } from '../../types';

interface SnowfallCanvasProps {
  enabled: boolean;
  intensity: SnowIntensity;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  layer: 0 | 1 | 2;
}

export const SnowfallCanvas: React.FC<SnowfallCanvasProps> = ({ enabled, intensity }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let lowPower = false;
    let flakes: Snowflake[] = [];
    let rafId = 0;
    let pausedByHidden = document.hidden;

    const rebuildFlakes = () => {
      const count = getSnowParticleCount(
        width,
        intensity,
        navigator.hardwareConcurrency || 4,
        lowPower
      );
      flakes = Array.from({ length: count }, (_, idx) => {
        const layer = (idx % 3) as 0 | 1 | 2;
        const radius =
          layer === 0
            ? 0.9 + Math.random() * 0.8
            : layer === 1
            ? 1.7 + Math.random() * 1.1
            : 2.7 + Math.random() * 1.4;
        const speedY =
          layer === 0
            ? 0.35 + Math.random() * 0.35
            : layer === 1
            ? 0.7 + Math.random() * 0.5
            : 1.15 + Math.random() * 0.7;
        const opacity =
          layer === 0
            ? 0.25 + Math.random() * 0.2
            : layer === 1
            ? 0.42 + Math.random() * 0.25
            : 0.65 + Math.random() * 0.28;

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius,
          speedY,
          swayAmp: 0.3 + layer * 0.35 + Math.random() * 0.4,
          swayFreq: 0.008 + Math.random() * 0.012,
          phase: Math.random() * Math.PI * 2,
          opacity,
          layer,
        };
      });
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildFlakes();
      if (reducedMotion) {
        drawFrame(0);
      }
    };

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = timeMs * 0.06;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!reducedMotion) {
          f.y += f.speedY;
          f.x += Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;

          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          else if (f.x < -8) f.x = width + 8;
        }

        ctx.save();
        ctx.globalAlpha = reducedMotion ? f.opacity * 0.65 : f.opacity;
        if (f.layer === 2) {
          ctx.shadowBlur = 7;
          ctx.shadowColor = 'rgba(224, 242, 254, 0.75)';
        } else if (f.layer === 1) {
          ctx.shadowBlur = 3;
          ctx.shadowColor = 'rgba(224, 242, 254, 0.45)';
        }
        ctx.fillStyle = f.layer === 2 ? '#F0F9FF' : '#E2E8F0';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const loop = (timeMs: number) => {
      if (!pausedByHidden && !reducedMotion) {
        drawFrame(timeMs);
        rafId = requestAnimationFrame(loop);
      }
    };

    const onVisibility = () => {
      pausedByHidden = document.hidden;
      if (!pausedByHidden && !reducedMotion) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(loop);
      }
    };

    // Detect battery saver if supported
    const navAny = navigator as unknown as {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    if (typeof navAny.getBattery === 'function') {
      navAny
        .getBattery()
        .then((bat) => {
          if (!bat.charging && bat.level <= 0.2) {
            lowPower = true;
            rebuildFlakes();
          }
        })
        .catch(() => {});
    }

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    if (reducedMotion) {
      drawFrame(0);
    } else if (!pausedByHidden) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, intensity]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="snowfall-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5]"
    />
  );
};
