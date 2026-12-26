import React, { useEffect, useRef } from 'react';

function createLeafSprite(tone, dark) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, 256, 512);

  // Matches Nudge Home's curved botanical leaf geometry (0.85 : 1.95 ratio)
  const drawLeafShape = () => {
    ctx.beginPath();
    ctx.moveTo(128, 492);
    ctx.lineTo(128, 438);
    ctx.bezierCurveTo(60, 415, 18, 290, 42, 160);
    ctx.bezierCurveTo(54, 92, 104, 38, 128, 16);
    ctx.bezierCurveTo(152, 38, 202, 92, 214, 160);
    ctx.bezierCurveTo(238, 290, 196, 415, 128, 438);
    ctx.closePath();
  };

  drawLeafShape();
  const baseGrad = ctx.createLinearGradient(128, 492, 128, 16);

  if (tone === 'sage') {
    baseGrad.addColorStop(0, dark ? '#446b4c' : '#38563e');
    baseGrad.addColorStop(0.25, dark ? '#588462' : '#4b7052');
    baseGrad.addColorStop(0.65, dark ? '#6fa079' : '#5c8465');
    baseGrad.addColorStop(0.9, dark ? '#89ba93' : '#759e7e');
    baseGrad.addColorStop(1, dark ? '#a6d1ae' : '#8eb497');
  } else if (tone === 'tomato') {
    baseGrad.addColorStop(0, '#8e2313');
    baseGrad.addColorStop(0.25, '#b9341f');
    baseGrad.addColorStop(0.6, '#e04832');
    baseGrad.addColorStop(0.85, '#ea5e48');
    baseGrad.addColorStop(1, '#f77d68');
  } else {
    baseGrad.addColorStop(0, '#c7c0b0');
    baseGrad.addColorStop(0.25, '#dcd5c4');
    baseGrad.addColorStop(0.65, '#ede6d6');
    baseGrad.addColorStop(0.9, '#f7f2e5');
    baseGrad.addColorStop(1, '#fdfbf6');
  }

  ctx.fillStyle = baseGrad;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle =
    tone === 'tomato'
      ? 'rgba(255,140,120,0.42)'
      : tone === 'sage'
        ? 'rgba(175,220,190,0.38)'
        : 'rgba(255,255,255,0.48)';
  ctx.stroke();

  ctx.save();
  drawLeafShape();
  ctx.clip();

  // Central midrib spine
  ctx.beginPath();
  ctx.moveTo(128, 492);
  ctx.quadraticCurveTo(127, 250, 128, 20);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle =
    tone === 'tomato' ? '#f5a698' : tone === 'sage' ? '#bad8c1' : '#ffffff';
  ctx.lineCap = 'round';
  ctx.stroke();

  // Lateral branching veins
  const veinCount = 10;
  const veinColor =
    tone === 'tomato'
      ? 'rgba(255,190,180,0.52)'
      : tone === 'sage'
        ? 'rgba(195,230,205,0.52)'
        : 'rgba(255,255,255,0.62)';

  for (let i = 0; i < veinCount; i++) {
    const t = (i + 1) / (veinCount + 1);
    const startY = 442 - t * 392;
    const spread = (1 - Math.pow(t - 0.45, 2) * 2.8) * 72;
    const liftY = 26 + t * 18;

    ctx.lineWidth = 1.6 * (1 - t * 0.4);
    ctx.strokeStyle = veinColor;

    ctx.beginPath();
    ctx.moveTo(128, startY);
    ctx.quadraticCurveTo(
      128 - spread * 0.5,
      startY - liftY * 0.4,
      128 - spread,
      startY - liftY
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, startY);
    ctx.quadraticCurveTo(
      128 + spread * 0.5,
      startY - liftY * 0.4,
      128 + spread,
      startY - liftY
    );
    ctx.stroke();
  }

  ctx.restore();
  return canvas;
}

/**
 * Shared Nudge/UnMocked botanical backdrop for all non-test screens:
 * - Back layer (z-0): Calm rolling sage hills silhouette
 * - Front layer (z-25, pointer-events: none): Veined falling leaves matched to Nudge Home size
 */
export default function RainBackground() {
  const hillsCanvasRef = useRef(null);
  const leavesCanvasRef = useRef(null);

  useEffect(() => {
    const hillsCanvas = hillsCanvasRef.current;
    const leavesCanvas = leavesCanvasRef.current;
    if (!hillsCanvas || !leavesCanvas) return;

    const hillsCtx = hillsCanvas.getContext('2d');
    const leavesCtx = leavesCanvas.getContext('2d');
    if (!hillsCtx || !leavesCtx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spritesLight = {
      sage: createLeafSprite('sage', false),
      tomato: createLeafSprite('tomato', false),
      offwhite: createLeafSprite('offwhite', false),
    };
    const spritesDark = {
      sage: createLeafSprite('sage', true),
      tomato: createLeafSprite('tomato', true),
      offwhite: createLeafSprite('offwhite', true),
    };

    let animationFrameId = 0;
    let lastDark = null;
    const mouse = { x: -1000, y: -1000 };

    const drawHills = (isDark) => {
      const w = hillsCanvas.width;
      const h = hillsCanvas.height;
      hillsCtx.clearRect(0, 0, w, h);
      hillsCtx.beginPath();
      hillsCtx.moveTo(0, h);
      for (let x = 0; x <= w; x += 80) {
        const yOff = Math.sin(x * 0.0028 + 0.5) * 28 + Math.cos(x * 0.0014) * 18;
        hillsCtx.lineTo(x, h - 72 + yOff);
      }
      hillsCtx.lineTo(w, h);
      hillsCtx.closePath();
      hillsCtx.fillStyle = isDark
        ? 'rgba(35, 45, 38, 0.45)'
        : 'rgba(78, 115, 85, 0.06)';
      hillsCtx.fill();
    };

    const resize = () => {
      hillsCanvas.width = window.innerWidth;
      hillsCanvas.height = window.innerHeight;
      leavesCanvas.width = window.innerWidth;
      leavesCanvas.height = window.innerHeight;
      lastDark = null;
    };

    window.addEventListener('resize', resize);
    resize();

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const spawnLeaf = (initial) => {
      const randTone = Math.random();
      const tone =
        randTone > 0.72 ? 'tomato' : randTone > 0.52 ? 'offwhite' : 'sage';
      const heightPx = 54 + Math.random() * 52;
      const widthPx = heightPx * (0.85 / 1.95);
      const fromLeft = !initial && Math.random() < 0.45;
      return {
        x: initial
          ? Math.random() * Math.max(360, leavesCanvas.width)
          : fromLeft
            ? -heightPx
            : Math.random() * leavesCanvas.width * 0.85,
        y: initial
          ? Math.random() * Math.max(360, leavesCanvas.height)
          : fromLeft
            ? Math.random() * leavesCanvas.height * 0.65
            : -heightPx,
        heightPx,
        widthPx,
        vy: 0.48 + Math.random() * 0.68,
        vx: 0.58 + Math.random() * 0.82,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.014,
        tiltPhase: Math.random() * Math.PI * 2,
        tiltSpeed: 0.018 + Math.random() * 0.02,
        swayAmp: 0.25 + Math.random() * 0.45,
        swaySpeed: 0.0012 + Math.random() * 0.0012,
        swayPhase: Math.random() * Math.PI * 2,
        opacity: 0.42 + Math.random() * 0.28,
        tone,
      };
    };

    const leafCount = reducedMotion
      ? 10
      : Math.min(26, Math.max(16, Math.floor(window.innerWidth / 58)));
    const leaves = Array.from({ length: leafCount }, () => spawnLeaf(true));

    const animate = (t) => {
      const isDark =
        document.documentElement.getAttribute('data-theme') === 'deepsage';
      if (isDark !== lastDark) {
        drawHills(isDark);
        lastDark = isDark;
      }

      leavesCtx.clearRect(0, 0, leavesCanvas.width, leavesCanvas.height);
      const sprites = isDark ? spritesDark : spritesLight;

      for (let i = 0; i < leaves.length; i++) {
        const leaf = leaves[i];
        if (!reducedMotion) {
          leaf.y += leaf.vy + Math.cos(t * leaf.swaySpeed + leaf.swayPhase) * 0.16;
          leaf.x += leaf.vx + Math.sin(t * leaf.swaySpeed + leaf.swayPhase) * leaf.swayAmp;
          leaf.angle += leaf.spin;
          leaf.tiltPhase += leaf.tiltSpeed;

          const dx = leaf.x - mouse.x;
          const dy = leaf.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 110) {
            const push = ((110 - dist) / 110) * 1.45;
            leaf.x += (dx / dist) * push;
            leaf.y += (dy / dist) * push * 0.75;
          }

          if (
            leaf.y > leavesCanvas.height + leaf.heightPx ||
            leaf.x > leavesCanvas.width + leaf.heightPx
          ) {
            leaves[i] = spawnLeaf(false);
          }
        }

        const l = leaves[i];
        const tiltScale = 0.42 + 0.58 * Math.abs(Math.cos(l.tiltPhase));

        leavesCtx.save();
        leavesCtx.globalAlpha = l.opacity;
        leavesCtx.translate(l.x, l.y);
        leavesCtx.rotate(l.angle);
        leavesCtx.scale(tiltScale, 1);
        leavesCtx.drawImage(
          sprites[l.tone],
          -l.widthPx * 0.5,
          -l.heightPx * 0.5,
          l.widthPx,
          l.heightPx
        );
        leavesCtx.restore();
      }

      if (!reducedMotion) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={hillsCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />
      <canvas
        ref={leavesCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 25,
          pointerEvents: 'none',
        }}
      />
    </>
  );
}
