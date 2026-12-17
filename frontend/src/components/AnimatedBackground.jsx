import React, { useEffect, useRef } from 'react';

/**
 * Full-viewport interactive Constellation Network background canvas.
 * Sits fixed behind the Login and Dashboard UI without capturing pointer events.
 */
function AnimatedBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const pointer = { x: -9999, y: -9999, active: false };
    let width = 0;
    let height = 0;
    let nodes = [];
    let animationFrameId = null;

    const createNodes = (w, h) => {
      const count = Math.min(75, Math.max(32, Math.floor((w * h) / 24000)));
      const palette = ['#6366f1', '#ec4899', '#0ea5e9'];
      return Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 2 + Math.random() * 2.2,
        hue: palette[idx % palette.length]
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = createNodes(width, height);
    };

    const renderFrame = (animate) => {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#f8fafc');
      bg.addColorStop(1, '#eef2ff');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const linkDist = width < 640 ? 110 : 145;
      const pointerDist = 165;

      const points = nodes.map((n) => {
        if (animate) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) {
            n.vx *= -1;
            n.x = Math.max(0, Math.min(width, n.x));
          }
          if (n.y < 0 || n.y > height) {
            n.vy *= -1;
            n.y = Math.max(0, Math.min(height, n.y));
          }
        }

        let px = n.x;
        let py = n.y;
        if (pointer.active) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < pointerDist && dist > 1) {
            const push = (1 - dist / pointerDist) * 16;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }
        return { px, py, r: n.r, hue: n.hue };
      });

      ctx.lineWidth = 1.1;
      for (let i = 0; i < points.length; i += 1) {
        const p1 = points[i];
        for (let j = i + 1; j < points.length; j += 1) {
          const p2 = points[j];
          const d = Math.hypot(p1.px - p2.px, p1.py - p2.py);
          if (d < linkDist) {
            ctx.strokeStyle = `rgba(99, 102, 241, ${(1 - d / linkDist) * 0.24})`;
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);
            ctx.stroke();
          }
        }

        if (pointer.active) {
          const dp = Math.hypot(p1.px - pointer.x, p1.py - pointer.y);
          if (dp < pointerDist) {
            ctx.strokeStyle = `rgba(236, 72, 153, ${(1 - dp / pointerDist) * 0.34})`;
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (const p of points) {
        ctx.fillStyle = p.hue;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (animate) {
        animationFrameId = window.requestAnimationFrame(() => renderFrame(true));
      }
    };

    const handleMouseMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleResize = () => {
      resize();
      if (reducedMotion) {
        renderFrame(false);
      }
    };

    resize();
    if (reducedMotion) {
      renderFrame(false);
    } else {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      window.addEventListener('mouseleave', handlePointerLeave);
      animationFrameId = window.requestAnimationFrame(() => renderFrame(true));
    }
    window.addEventListener('resize', handleResize);

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none'
      }}
    />
  );
}

export default AnimatedBackground;
