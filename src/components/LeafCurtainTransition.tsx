'use client';

import React, { useEffect, useRef } from 'react';

interface SingleLeafTransitionProps {
  isActive: boolean;
  onMidpoint: () => void;
  onComplete: () => void;
}

// -----------------------------------------------------------------
// Draw one ultra-detailed botanical leaf on a canvas
// The leaf fills the canvas corner-to-corner at its peak size
// -----------------------------------------------------------------
function drawSingleLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,          // current centre X
  cy: number,          // current centre Y
  size: number,        // half-height of leaf (px)
  angle: number,       // rotation in radians
  tumblingAngle: number, // secondary slow tumble
  opacity: number
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  // 3-D tumbling foreshortening on the minor axis
  ctx.scale(Math.abs(Math.cos(tumblingAngle)), 1.0);

  const w = size * 0.44;   // half-width at the widest point
  const h = size;          // half-height

  // ---- Silhouette ----
  ctx.beginPath();
  // Start at the petiole tip (bottom)
  ctx.moveTo(0, h * 0.92);
  ctx.lineTo(0, h * 0.78);
  // Left edge — bezier to tip
  ctx.bezierCurveTo(-w * 0.18, h * 0.72, -w * 1.0, h * 0.38, -w * 0.60, -h * 0.08);
  ctx.bezierCurveTo(-w * 0.42, -h * 0.44, -w * 0.12, -h * 0.72, 0, -h);
  // Right edge — mirror
  ctx.bezierCurveTo(w * 0.12, -h * 0.72, w * 0.42, -h * 0.44, w * 0.60, -h * 0.08);
  ctx.bezierCurveTo(w * 1.0, h * 0.38, w * 0.18, h * 0.72, 0, h * 0.78);
  ctx.closePath();

  // ---- Gradient fill (sage → bright sage → chartreuse tip) ----
  const fillGrad = ctx.createLinearGradient(0, h * 0.92, 0, -h);
  fillGrad.addColorStop(0.00, '#2e4c35');   // Deep base shadow
  fillGrad.addColorStop(0.18, '#3f6447');   // Dark sage mid
  fillGrad.addColorStop(0.42, '#517c59');   // Sage body
  fillGrad.addColorStop(0.65, '#6a9870');   // Mid-vein highlight
  fillGrad.addColorStop(0.82, '#7cb580');   // Light sage tip
  fillGrad.addColorStop(1.00, '#96cc9a');   // Backlit tip

  ctx.fillStyle = fillGrad;
  ctx.shadowColor = 'rgba(20, 50, 28, 0.42)';
  ctx.shadowBlur = size * 0.18;
  ctx.shadowOffsetX = size * 0.04;
  ctx.shadowOffsetY = size * 0.08;
  ctx.fill();

  // ---- Specular rim light (subtle bright edge) ----
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.lineWidth = size * 0.012;
  ctx.strokeStyle = 'rgba(190, 230, 195, 0.35)';
  ctx.stroke();

  // ---- Midrib spine ----
  ctx.beginPath();
  ctx.moveTo(0, h * 0.90);
  ctx.quadraticCurveTo(size * 0.018, 0, 0, -h * 0.98);
  ctx.lineWidth = Math.max(2, size * 0.028);
  ctx.strokeStyle = 'rgba(220, 245, 222, 0.75)';
  ctx.lineCap = 'round';
  ctx.stroke();

  // ---- Lateral veins ----
  const veinPairs = 10;
  for (let i = 0; i < veinPairs; i++) {
    const t = (i + 1) / (veinPairs + 1);
    const vy = h * 0.75 - t * (h * 1.65);
    const spread = (1 - Math.pow((t - 0.42) * 2.1, 2)) * w * 1.05;
    const liftY = h * 0.09 * (0.5 + t * 0.5);

    ctx.lineWidth = Math.max(0.8, size * 0.013 * (1 - t * 0.5));
    ctx.strokeStyle = `rgba(200, 238, 205, ${0.55 - t * 0.18})`;

    // Left vein
    ctx.beginPath();
    ctx.moveTo(0, vy);
    ctx.quadraticCurveTo(-spread * 0.52, vy - liftY * 0.38, -spread, vy - liftY);
    ctx.stroke();

    // Right vein
    ctx.beginPath();
    ctx.moveTo(0, vy);
    ctx.quadraticCurveTo(spread * 0.52, vy - liftY * 0.38, spread, vy - liftY);
    ctx.stroke();

    // Secondary veinlets (every other pair)
    if (i % 2 === 0) {
      ctx.lineWidth = Math.max(0.5, size * 0.007);
      ctx.strokeStyle = `rgba(180, 220, 185, ${0.28 - t * 0.1})`;

      ctx.beginPath();
      ctx.moveTo(-spread * 0.6, vy - liftY * 0.5);
      ctx.quadraticCurveTo(-spread * 0.78, vy - liftY * 0.72, -spread * 0.9, vy - liftY * 0.62);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(spread * 0.6, vy - liftY * 0.5);
      ctx.quadraticCurveTo(spread * 0.78, vy - liftY * 0.72, spread * 0.9, vy - liftY * 0.62);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// -----------------------------------------------------------------
// Component — single leaf glides from top-left corner to centre,
// grows to cover the full viewport, then exits bottom-right
// -----------------------------------------------------------------
export default function LeafCurtainTransition({
  isActive,
  onMidpoint,
  onComplete,
}: SingleLeafTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const firedRef  = useRef(false);

  useEffect(() => {
    if (!isActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width  = W;
    canvas.height = H;
    firedRef.current = false;

    // Viewport diagonal — the leaf needs to reach this size to fully
    // cover the screen even when rotated
    const diagPx = Math.sqrt(W * W + H * H);

    // Key-frame timeline (ms)
    const T_ENTER_END  = 440;   // leaf reaches screen centre
    const T_EXIT_START = 480;   // brief pause at peak
    const T_TOTAL      = 980;   // animation over
    const T_MIDPOINT   = 460;   // when to swap screen content

    // Leaf starts top-left, tip just off screen
    const startX = -diagPx * 0.06;
    const startY = -diagPx * 0.06;
    const peakX  = W * 0.50;
    const peakY  = H * 0.48;
    const endX   = W + diagPx * 0.08;
    const endY   = H + diagPx * 0.06;

    // Rotation: starts pointing top-left-to-bottom-right (≈ 45°), rotates gently
    const startAngle = -Math.PI * 0.42;
    const peakAngle  = -Math.PI * 0.38;
    const endAngle   = -Math.PI * 0.30;

    // Size: tiny → huge (covers diagonal) → back to natural
    const startSize = diagPx * 0.06;
    const peakSize  = diagPx * 0.72;
    const endSize   = diagPx * 0.80;

    const t0 = performance.now();
    let raf: number;

    // Smooth easing
    const easeOut = (t: number, p = 2.4) => 1 - Math.pow(1 - t, p);
    const easeIn  = (t: number, p = 2.4) => Math.pow(t, p);
    const lerp    = (a: number, b: number, t: number) => a + (b - a) * t;

    const frame = (now: number) => {
      const elapsed = now - t0;
      const globalP = Math.min(elapsed / T_TOTAL, 1);

      ctx.clearRect(0, 0, W, H);

      let cx: number, cy: number, size: number, angle: number, opacity: number;
      const tumble = elapsed * 0.0012; // gentle continuous tumble

      if (elapsed <= T_ENTER_END) {
        // Phase 1: glide in from top-left corner to centre
        const p = easeOut(elapsed / T_ENTER_END, 2.6);
        cx    = lerp(startX, peakX, p);
        cy    = lerp(startY, peakY, p);
        size  = lerp(startSize, peakSize, p);
        angle = lerp(startAngle, peakAngle, p);
        opacity = easeOut(elapsed / (T_ENTER_END * 0.35));
      } else if (elapsed <= T_EXIT_START) {
        // Phase 2: fully covering, brief moment at peak
        cx    = peakX;
        cy    = peakY;
        size  = peakSize;
        angle = peakAngle;
        opacity = 1;
      } else {
        // Phase 3: sweep out toward bottom-right
        const p = easeIn((elapsed - T_EXIT_START) / (T_TOTAL - T_EXIT_START), 2.2);
        cx    = lerp(peakX, endX, p);
        cy    = lerp(peakY, endY, p);
        size  = lerp(peakSize, endSize, p);
        angle = lerp(peakAngle, endAngle, p);
        // Fade out in the final 30%
        opacity = p > 0.70 ? easeOut(1 - (p - 0.70) / 0.30) : 1;
      }

      // Midpoint trigger — swap screen content when leaf is at peak
      if (elapsed >= T_MIDPOINT && !firedRef.current) {
        firedRef.current = true;
        onMidpoint();
      }

      drawSingleLeaf(ctx, cx, cy, size, angle, tumble, opacity);

      if (globalP < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        onComplete();
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [isActive, onMidpoint, onComplete]);

  if (!isActive) return null;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto overflow-hidden"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
