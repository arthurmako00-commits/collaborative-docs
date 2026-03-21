import { useEffect, useRef, useCallback, useState } from 'react';

interface EditorRulerProps {
  orientation: 'horizontal' | 'vertical';
  length: number;
  offset?: number;
  /** Left margin in px (horizontal only) */
  marginLeft?: number;
  /** Right margin in px (horizontal only) */
  marginRight?: number;
  onMarginLeftChange?: (px: number) => void;
  onMarginRightChange?: (px: number) => void;
}

const TICK_SMALL = 5;
const TICK_MEDIUM = 10;
const TICK_LARGE = 15;
const CM_PX = 37.8;
const HANDLE_W = 8;
const MIN_MARGIN = 10;
const THICKNESS = 24;

export default function EditorRuler({
  orientation,
  length,
  offset = 0,
  marginLeft = 64,
  marginRight = 64,
  onMarginLeftChange,
  onMarginRightChange,
}: EditorRulerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isHorizontal = orientation === 'horizontal';
  const [hoveredHandle, setHoveredHandle] = useState<'left' | 'right' | null>(null);
  const [dragging, setDragging] = useState<'left' | 'right' | null>(null);
  const [tooltipValue, setTooltipValue] = useState<number | null>(null);
  const [tooltipX, setTooltipX] = useState(0);

  // Draw the ruler canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const w = isHorizontal ? length : THICKNESS;
    const h = isHorizontal ? THICKNESS : length;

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

    // Active area (between margins) — slightly lighter
    if (isHorizontal) {
      ctx.fillStyle = 'hsl(0, 0%, 100%)';
      ctx.fillRect(marginLeft, 0, length - marginLeft - marginRight, h);
    }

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

    // Ticks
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

      if (isHorizontal) {
        ctx.beginPath();
        ctx.moveTo(pos, h);
        ctx.lineTo(pos, h - TICK_LARGE);
        ctx.stroke();
        if (cm > 0) ctx.fillText(`${cm}`, pos, 2);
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

    // Draw margin handles (horizontal only)
    if (isHorizontal) {
      const drawHandle = (x: number, which: 'left' | 'right') => {
        const isActive = hoveredHandle === which || dragging === which;
        ctx.save();
        // Triangle handle
        ctx.fillStyle = isActive ? 'hsl(215, 60%, 42%)' : 'hsl(220, 10%, 56%)';
        ctx.beginPath();
        const hw = 6;
        ctx.moveTo(x, h);
        ctx.lineTo(x - hw, h - 12);
        ctx.lineTo(x + hw, h - 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawHandle(marginLeft, 'left');
      drawHandle(length - marginRight, 'right');
    }
  }, [length, offset, isHorizontal, marginLeft, marginRight, hoveredHandle, dragging]);

  // Handle mouse interactions for horizontal ruler
  const getHandleAtX = useCallback(
    (clientX: number): 'left' | 'right' | null => {
      if (!isHorizontal || !containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const leftPos = marginLeft;
      const rightPos = length - marginRight;
      if (Math.abs(x - leftPos) < 10) return 'left';
      if (Math.abs(x - rightPos) < 10) return 'right';
      return null;
    },
    [isHorizontal, marginLeft, marginRight, length],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isHorizontal) return;
      if (dragging) return; // handled by document listener
      setHoveredHandle(getHandleAtX(e.clientX));
    },
    [isHorizontal, dragging, getHandleAtX],
  );

  const handleMouseLeave = useCallback(() => {
    if (!dragging) {
      setHoveredHandle(null);
      setTooltipValue(null);
    }
  }, [dragging]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!isHorizontal || !containerRef.current) return;
      const which = getHandleAtX(e.clientX);
      if (!which) return;
      e.preventDefault();
      setDragging(which);

      const rect = containerRef.current.getBoundingClientRect();
      const startX = e.clientX;
      const startMargin = which === 'left' ? marginLeft : marginRight;

      const onMove = (ev: MouseEvent) => {
        const diff = ev.clientX - startX;
        let newMargin: number;
        if (which === 'left') {
          newMargin = Math.max(MIN_MARGIN, Math.min(length - marginRight - 100, startMargin + diff));
          onMarginLeftChange?.(newMargin);
        } else {
          newMargin = Math.max(MIN_MARGIN, Math.min(length - marginLeft - 100, startMargin - diff));
          onMarginRightChange?.(newMargin);
        }
        // Tooltip
        const cm = (newMargin / CM_PX).toFixed(1);
        setTooltipValue(parseFloat(cm));
        setTooltipX(ev.clientX - rect.left);
      };

      const onUp = () => {
        setDragging(null);
        setTooltipValue(null);
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [isHorizontal, marginLeft, marginRight, length, getHandleAtX, onMarginLeftChange, onMarginRightChange],
  );

  // Double-click to reset margins
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!isHorizontal) return;
      const which = getHandleAtX(e.clientX);
      if (which === 'left') onMarginLeftChange?.(64);
      if (which === 'right') onMarginRightChange?.(64);
    },
    [isHorizontal, getHandleAtX, onMarginLeftChange, onMarginRightChange],
  );

  const cursor = isHorizontal
    ? hoveredHandle || dragging
      ? 'col-resize'
      : 'default'
    : 'default';

  return (
    <div
      ref={containerRef}
      className="relative shrink-0 select-none"
      style={{
        width: isHorizontal ? length : THICKNESS,
        height: isHorizontal ? THICKNESS : length,
        cursor,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
    >
      <canvas
        ref={canvasRef}
        className="shrink-0 select-none"
        style={{
          width: isHorizontal ? length : THICKNESS,
          height: isHorizontal ? THICKNESS : length,
        }}
      />
      {/* Tooltip */}
      {tooltipValue !== null && isHorizontal && (
        <div
          className="absolute -top-7 px-1.5 py-0.5 rounded text-[10px] font-medium bg-foreground text-background shadow-md pointer-events-none whitespace-nowrap z-30"
          style={{ left: tooltipX, transform: 'translateX(-50%)' }}
        >
          {tooltipValue} cm
        </div>
      )}
    </div>
  );
}
