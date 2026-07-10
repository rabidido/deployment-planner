import { useEffect, useRef } from 'react';

// Magnifier loupe. During a drag the dragged shape is offset above the finger
// (see Board) and this loupe shows a magnified, crosshaired view of that spot
// so placement can be judged precisely without the finger occluding it.

const DIAMETER = 120;
const ZOOM = 2.2;
const GAP = 22; // px between the magnified point and the loupe

interface LoupeProps {
  visible: boolean;
  /** Point to magnify, in container-relative screen px. */
  centerX: number;
  centerY: number;
  containerW: number;
  containerH: number;
  /** Returns the Konva layer's backing canvas to sample from. */
  getSource: () => HTMLCanvasElement | null;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

export function Loupe({
  visible,
  centerX,
  centerY,
  containerW,
  containerH,
  getSource,
}: LoupeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const R = DIAMETER / 2;

  // Prefer to sit above the point; flip below if there's no room.
  let top = centerY - DIAMETER - GAP;
  if (top < 0) top = centerY + GAP;
  top = clamp(top, 0, Math.max(0, containerH - DIAMETER));
  const left = clamp(centerX - R, 0, Math.max(0, containerW - DIAMETER));

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    const source = getSource();
    if (!canvas || !source) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = source.width / (containerW || 1); // device pixels per css px
    const sample = DIAMETER / ZOOM; // css px sampled
    const sw = sample * ratio;
    const sx = centerX * ratio - sw / 2;
    const sy = centerY * ratio - sw / 2;

    ctx.clearRect(0, 0, DIAMETER, DIAMETER);
    ctx.save();
    ctx.beginPath();
    ctx.arc(R, R, R - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, DIAMETER, DIAMETER);
    try {
      ctx.drawImage(source, sx, sy, sw, sw, 0, 0, DIAMETER, DIAMETER);
    } catch {
      /* sampling outside the source bounds — leave the white fill */
    }
    // crosshair at the magnified point
    ctx.strokeStyle = 'rgba(47,111,94,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(R - 10, R);
    ctx.lineTo(R + 10, R);
    ctx.moveTo(R, R - 10);
    ctx.lineTo(R, R + 10);
    ctx.stroke();
    ctx.restore();
  }, [visible, centerX, centerY, containerW, getSource, R]);

  if (!visible) return null;
  return (
    <canvas
      ref={canvasRef}
      className="loupe"
      width={DIAMETER}
      height={DIAMETER}
      style={{ left, top, width: DIAMETER, height: DIAMETER }}
    />
  );
}
