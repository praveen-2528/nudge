import React, { useEffect, useRef } from 'react';

/**
 * Calm Nudge botanical sage backdrop: soft warm/sage hills & gently drifting
 * sage leaves that yield smoothly around the pointer.
 */
export default function RainBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let leaves = [];
    const mouse = { x: -1000, y: -1000 };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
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

    class BotanicalParticle {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        this.x = Math.random() * canvas.width;
        this.y = initial ? Math.random() * canvas.height : -16;
        this.size = Math.random() * 5.5 + 3.5;
        this.vy = Math.random() * 0.45 + 0.22;
        this.vx = (Math.random() - 0.5) * 0.28;
        this.angle = Math.random() * Math.PI * 2;
        this.spin = (Math.random() - 0.5) * 0.014;
        this.swayOffset = Math.random() * Math.PI * 2;
        this.opacity = Math.random() * 0.22 + 0.08;
        this.isTomato = Math.random() < 0.14;
      }

      update(t) {
        this.y += this.vy;
        this.x += this.vx + Math.sin(t * 0.001 + this.swayOffset) * 0.22;
        this.angle += this.spin;

        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 90) {
          const push = ((90 - dist) / 90) * 1.15;
          this.x += (dx / dist) * push;
          this.y += (dy / dist) * push * 0.6;
        }

        if (this.y > canvas.height + 20 || this.x < -30 || this.x > canvas.width + 30) {
          this.reset(false);
        }
      }

      draw(isDark) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size, this.size * 0.48, 0, 0, Math.PI * 2);
        if (this.isTomato) {
          ctx.fillStyle = isDark
            ? `rgba(255, 87, 61, ${this.opacity * 0.9})`
            : `rgba(226, 74, 51, ${this.opacity * 0.85})`;
        } else {
          ctx.fillStyle = isDark
            ? `rgba(111, 160, 121, ${this.opacity * 1.1})`
            : `rgba(78, 115, 85, ${this.opacity})`;
        }
        ctx.fill();
        ctx.restore();
      }
    }

    const leafCount = Math.min(28, Math.max(14, Math.floor(window.innerWidth / 55)));
    for (let i = 0; i < leafCount; i++) {
      leaves.push(new BotanicalParticle());
    }

    const animate = (t) => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'deepsage';
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle layered sage hills silhouette matching Nudge Shan-Shui warmth
      const h = canvas.height;
      const w = canvas.width;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 80) {
        const yOff = Math.sin(x * 0.0028 + 0.5) * 28 + Math.cos(x * 0.0014) * 18;
        ctx.lineTo(x, h - 72 + yOff);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(35, 45, 38, 0.45)' : 'rgba(78, 115, 85, 0.06)';
      ctx.fill();

      for (const leaf of leaves) {
        leaf.update(t);
        leaf.draw(isDark);
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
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
  );
}
