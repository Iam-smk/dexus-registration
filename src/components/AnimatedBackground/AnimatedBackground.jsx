import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export default function AnimatedBackground() {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef(null);
  const glowRef = useRef(null);

  // Interactive mouse-follow glow (direct DOM transform, zero React re-renders)
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    let rafId = null;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 3;

    const handleMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          if (glowRef.current) {
            glowRef.current.style.transform = `translate3d(${targetX - 240}px, ${targetY - 240}px, 0)`;
          }
          rafId = null;
        });
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  // Lightweight floating data particles & neural constellation links
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const isMobile = width < 768;
    const particleCount = isMobile ? 22 : 48;

    const particles = Array.from({ length: particleCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.38,
      vy: (Math.random() - 0.5) * 0.38,
      radius: Math.random() * 1.8 + 0.9,
      color: idx % 3 === 0 ? '217, 70, 239' : '4, 210, 253',
      alpha: Math.random() * 0.45 + 0.2,
    }));

    let animId;
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();

        if (!isMobile) {
          for (let j = i + 1; j < particles.length; j += 1) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 15500) {
              const opacity = (1 - distSq / 15500) * 0.14;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(4, 210, 253, ${opacity})`;
              ctx.lineWidth = 0.7;
              ctx.stroke();
            }
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [prefersReduced]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070E23]">
      {/* Deep radial vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(16, 36, 86, 0.52) 0%, rgba(7, 14, 35, 0.94) 55%, #010309 100%)',
        }}
      />

      {/* Moving grid overlay */}
      <div
        className="cyber-grid absolute inset-0 opacity-45"
        style={{
          maskImage: 'radial-gradient(ellipse at 50% 35%, black 25%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 35%, black 25%, transparent 80%)',
        }}
      />

      {/* Ambient glowing orbs matching poster cyan & magenta */}
      <div className="animate-aurora-slow absolute -left-28 top-16 h-[420px] w-[420px] rounded-full bg-[#04D2FD]/12 blur-[120px]" />
      <div className="animate-aurora-reverse absolute -right-24 top-1/3 h-[460px] w-[460px] rounded-full bg-[#D946EF]/12 blur-[130px]" />
      <div className="animate-aurora-slow absolute bottom-0 left-1/3 h-[360px] w-[360px] rounded-full bg-[#FF0030]/[0.07] blur-[120px]" />

      {/* Interactive desktop cursor glow */}
      {!prefersReduced && (
        <div
          ref={glowRef}
          className="hidden h-[480px] w-[480px] rounded-full opacity-60 transition-opacity duration-300 md:block"
          style={{
            background:
              'radial-gradient(circle, rgba(4,210,253,0.12) 0%, rgba(217,70,239,0.06) 35%, transparent 70%)',
            willChange: 'transform',
          }}
        />
      )}

      {/* Floating data particles canvas */}
      {!prefersReduced && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-80" />
      )}
    </div>
  );
}
