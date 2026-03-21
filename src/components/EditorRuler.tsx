import { useEffect, useRef, useCallback, useState } from 'react';

interface EditorRulerProps {
  orientation: 'horizontal' | 'vertical';
  length: number;
  offset?: number;
  /** Horizontal only */
  marginLeft?: number;
  /** Horizontal only */
  marginRight?: number;
  /** Vertical only */
  marginTop?: number;
  /** Vertical only */
  marginBottom?: number;
  onMarginLeftChange?: (px: number) => void;
  onMarginRightChange?: (px: number) => void;
  onMarginTopChange?: (px: number) => void;
  onMarginBottomChange?: (px: number) => void;
}

const TICK_SMALL = 5;
const TICK_MEDIUM = 10;
const TICK_LARGE = 15;
const CM_PX = 37.8;
const MIN_MARGIN = 10;
const MIN_CONTENT_SPAN = 120;
const THICKNESS = 24;
const DEFAULT_HORIZONTAL_MARGIN = 64;
const DEFAULT_VERTICAL_MARGIN = 72;

function token(name: string, fallback: string) {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw ? `hsl(${raw})` : fallback;
}

export default function EditorRuler({
  orientation,
  length,
  offset = 0,
  marginLeft = DEFAULT_HORIZONTAL_MARGIN,
  marginRight = DEFAULT_HORIZONTAL_MARGIN,
  marginTop = DEFAULT_VERTICAL_MARGIN,
  marginBottom = DEFAULT_VERTICAL_MARGIN,
  onMarginLeftChange,
  onMarginRightChange,
  onMarginTopChange,
  onMarginBottomChange,
}: EditorRulerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isHorizontal = orientation === 'horizontal';
  const startMargin = isHorizontal ? marginLeft : marginTop;
  const endMargin = isHorizontal ? marginRight : marginBottom;
  const [hoveredHandle, setHoveredHandle] = useState<'start' | 'end' | null>(null);
  const [dragging, setDragging] = useState<'start' | 'end' | null>(null);
  const [tooltipValue, setTooltipValue] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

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

    const muted = token('--muted', 'hsl(220 14% 96%)');
    const card = token('--card', 'hsl(0 0% 100%)');
    const border = token('--border', 'hsl(220 13% 90%)');
    const mutedForeground = token('--muted-foreground', 'hsl(220 10% 46%)');
    const primary = token('--primary', 'hsl(215 60% 42%)');

    // Background
    ctx.fillStyle = muted;
    ctx.fillRect(0, 0, w, h);

    // Active area (between margins)
    if (isHorizontal) {
      ctx.fillStyle = card;
      ctx.fillRect(startMargin, 0, length - startMargin - endMargin, h);
    } else {
      ctx.fillStyle = card;
      ctx.fillRect(0, startMargin, w, length - startMargin - endMargin);
    }

    // Border
    ctx.strokeStyle = border;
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
    ctx.fillStyle = mutedForeground;
    ctx.strokeStyle = mutedForeground;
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

    const drawHandle = (pos: number, which: 'start' | 'end') => {
      const isActive = hoveredHandle === which || dragging === which;
      ctx.save();
      ctx.fillStyle = isActive ? primary : mutedForeground;

      if (isHorizontal) {
        const hw = 6;
        ctx.beginPath();
        ctx.moveTo(pos, h);
        ctx.lineTo(pos - hw, h - 12);
        ctx.lineTo(pos + hw, h - 12);
        ctx.closePath();
      } else {
        const hh = 6;
        ctx.beginPath();
        ctx.moveTo(w, pos);
        ctx.lineTo(w - 12, pos - hh);
        ctx.lineTo(w - 12, pos + hh);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
    };

    if (isHorizontal || !isHorizontal) {
      drawHandle(startMargin, 'start');
      drawHandle(length - endMargin, 'end');
    }
  }, [length, offset, isHorizontal, startMargin, endMargin, hoveredHandle, dragging]);

  // Handle mouse interactions
  const getHandleAtCursor = useCallback(
    (clientX: number, clientY: number): 'start' | 'end' | null => {
      if (!containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      if (isHorizontal) {
        const leftPos = startMargin;
        const rightPos = length - endMargin;
        if (Math.abs(x - leftPos) < 10) return 'start';
        if (Math.abs(x - rightPos) < 10) return 'end';
        return null;
      }

      const topPos = startMargin;
      const bottomPos = length - endMargin;
      if (Math.abs(y - topPos) < 10) return 'start';
      if (Math.abs(y - bottomPos) < 10) return 'end';
      return null;
    },
    [isHorizontal, startMargin, endMargin, length],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragging) return; // handled by document listener
      setHoveredHandle(getHandleAtCursor(e.clientX, e.clientY));
    },
    [dragging, getHandleAtCursor],
  );

  const handleMouseLeave = useCallback(() => {
    if (!dragging) {
      setHoveredHandle(null);
      setTooltipValue(null);
    }
  }, [dragging]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!containerRef.current) return;
      const which = getHandleAtCursor(e.clientX, e.clientY);
      if (!which) return;
      e.preventDefault();
      setDragging(which);

      const rect = containerRef.current.getBoundingClientRect();
      const startPointer = isHorizontal ? e.clientX : e.clientY;
      const startValue = which === 'start' ? startMargin : endMargin;

      const updateStart = isHorizontal ? onMarginLeftChange : onMarginTopChange;
      const updateEnd = isHorizontal ? onMarginRightChange : onMarginBottomChange;

      const onMove = (ev: MouseEvent) => {
        const pointer = isHorizontal ? ev.clientX : ev.clientY;
        const diff = pointer - startPointer;
        let newMargin: number;

        if (which === 'start') {
          newMargin = Math.max(MIN_MARGIN, Math.min(length - endMargin - MIN_CONTENT_SPAN, startValue + diff));
          updateStart?.(newMargin);
        } else {
          newMargin = Math.max(MIN_MARGIN, Math.min(length - startMargin - MIN_CONTENT_SPAN, startValue - diff));
          updateEnd?.(newMargin);
        }

        const cm = (newMargin / CM_PX).toFixed(1);
        setTooltipValue(parseFloat(cm));
        setTooltipPos({ x: ev.clientX - rect.left, y: ev.clientY - rect.top });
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
    [isHorizontal, startMargin, endMargin, length, getHandleAtCursor, onMarginLeftChange, onMarginRightChange, onMarginTopChange, onMarginBottomChange],
  );

  // Double-click to reset margins
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      const which = getHandleAtCursor(e.clientX, e.clientY);
      if (!which) return;

      if (isHorizontal) {
        if (which === 'start') onMarginLeftChange?.(DEFAULT_HORIZONTAL_MARGIN);
        if (which === 'end') onMarginRightChange?.(DEFAULT_HORIZONTAL_MARGIN);
      } else {
        if (which === 'start') onMarginTopChange?.(DEFAULT_VERTICAL_MARGIN);
        if (which === 'end') onMarginBottomChange?.(DEFAULT_VERTICAL_MARGIN);
      }
    },
    [isHorizontal, getHandleAtCursor, onMarginLeftChange, onMarginRightChange, onMarginTopChange, onMarginBottomChange],
  );

  const cursor = hoveredHandle || dragging
    ? isHorizontal
      ? 'col-resize'
      : 'row-resize'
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
      {tooltipValue !== null && (
        <div
          className="absolute -top-7 px-1.5 py-0.5 rounded text-[10px] font-medium bg-foreground text-background shadow-md pointer-events-none whitespace-nowrap z-30"
          style={
            isHorizontal
              ? { left: tooltipPos.x, transform: 'translateX(-50%)' }
              : {
                  left: '100%',
                  top: tooltipPos.y,
                  marginLeft: 6,
                  transform: 'translateY(-50%)',
                }
          }
        >
          {tooltipValue} cm
        </div>
      )}
    </div>
  );
}
