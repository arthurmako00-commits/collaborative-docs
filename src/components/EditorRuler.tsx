import { useEffect, useRef, useState } from 'react';

interface EditorRulerProps {
  orientation: 'horizontal' | 'vertical';
  /** Length in px the ruler should cover */
  length: number;
  /** Offset in px (scroll position) */
  offset?: number;
}

const TICK_SMALL = 5;
const TICK_MEDIUM = 10;
const TICK_LARGE = 15;
const CM_PX = 37.8; // 1cm ≈ 37.8px at 96dpi

export default function EditorRuler({ orientation, length, offset = 0 }: EditorRulerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isHorizontal = orientation === 'horizontal';
  const thickness = 20;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const w = isHorizontal ? length : thickness;
    const h = isHorizontal ? thickness : length;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = 'hsl(220, 14%, 96%)';
    ctx.fillRect(0, 0, w, h);

    // Border
    ctx.strokeStyle = 'hsl(220, 13%, 87%)';
    ctx.lineWidth = 0.5;
    if (isHorizontal) {
      ctx.beginPath();
      ctx.moveTo(0, h - 0.5);
      ctx.lineTo(w, h - 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(w - 0.5, 0);
      ctx.lineTo(w - 0.5, h);
      ctx.stroke();
    }

    // Draw ticks
    ctx.fillStyle = 'hsl(220, 10%, 46%)';
    ctx.strokeStyle = 'hsl(220, 10%, 46%)';
    ctx.lineWidth = 0.5;
    ctx.font = '9px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const totalCm = Math.ceil(length / CM_PX) + 1;

    for (let cm = 0; cm <= totalCm; cm++) {
      const pos = cm * CM_PX - offset;
      if (pos < -CM_PX || pos > length + CM_PX) continue;

      // Full cm tick
      if (isHorizontal) {
        ctx.beginPath();
        ctx.moveTo(pos, h);
        ctx.lineTo(pos, h - TICK_LARGE);
        ctx.stroke();
        if (cm > 0) {
          ctx.fillText(`${cm}`, pos, 2);
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(w, pos);
        ctx.lineTo(w - TICK_LARGE, pos);
        ctx.stroke();
        if (cm > 0) {
          ctx.save();
          ctx.translate(3, pos);
          ctx.rotate(-Math.PI / 2);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(`${cm}`, 0, 0);
          ctx.restore();
        }
      }

      // Half cm tick
      const halfPos = pos + CM_PX / 2;
      if (halfPos >= 0 && halfPos <= length) {
        if (isHorizontal) {
          ctx.beginPath();
          ctx.moveTo(halfPos, h);
          ctx.lineTo(halfPos, h - TICK_MEDIUM);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(w, halfPos);
          ctx.lineTo(w - TICK_MEDIUM, halfPos);
          ctx.stroke();
        }
      }

      // Quarter cm ticks
      for (const frac of [0.25, 0.75]) {
        const qPos = pos + CM_PX * frac;
        if (qPos >= 0 && qPos <= length) {
          if (isHorizontal) {
            ctx.beginPath();
            ctx.moveTo(qPos, h);
            ctx.lineTo(qPos, h - TICK_SMALL);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(w, qPos);
            ctx.lineTo(w - TICK_SMALL, qPos);
            ctx.stroke();
          }
        }
      }
    }
  }, [length, offset, isHorizontal, thickness]);

  return (
    <canvas
      ref={canvasRef}
      className="shrink-0 select-none pointer-events-none"
      style={{
        width: isHorizontal ? length : thickness,
        height: isHorizontal ? thickness : length,
      }}
    />
  );
}
