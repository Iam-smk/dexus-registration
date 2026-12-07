import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DEPARTMENT_INFO, SYMPOSIUM_INFO } from '../../data/symposiumData';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const PHASES = [
  'Initializing Neural Core...',
  'Syncing ANJAC Symposium Matrix...',
  'Calibrating 7 Event Arenas...',
  'DEXUS 2K26 Ready',
];

export default function Loader({ onComplete }) {
  const prefersReduced = useReducedMotion();
  const [progress, setProgress] = useState(prefersReduced ? 100 : 0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (prefersReduced) {
      const t = setTimeout(() => {
        setDone(true);
        onComplete?.();
      }, 220);
      return () => clearTimeout(t);
    }

    let frame;
    const start = performance.now();
    const duration = 1450;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 30) setPhaseIdx(0);
      else if (pct < 65) setPhaseIdx(1);
      else if (pct < 92) setPhaseIdx(2);
      else setPhaseIdx(3);

      if (elapsed < duration) {
        frame = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setDone(true);
          onComplete?.();
        }, 260);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onComplete, prefersReduced]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="dexus-loader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.04,
            filter: 'blur(8px)',
            transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
          }}
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070E23] px-6 ${
            done ? 'pointer-events-none' : ''
          }`}
          aria-label="Loading DEXUS 2K26"
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-1/2 top-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#04D2FD]/15 blur-[110px]" />
            <div className="absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D946EF]/15 blur-[90px]" />
          </div>

          <div className="relative flex flex-col items-center text-center">
            {/* Rotating dual HUD rings */}
            <div className="relative mb-6 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="absolute h-52 w-52 rounded-full border border-dashed border-[#04D2FD]/35 sm:h-64 sm:w-64"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                className="absolute h-44 w-44 rounded-full border border-[#D946EF]/35 sm:h-52 sm:w-52"
              />
              <motion.img
                src={DEPARTMENT_INFO.dexusLogoUrl}
                onError={(e) => {
                  e.currentTarget.src = DEPARTMENT_INFO.dexusLogoFallbackUrl;
                }}
                alt="DEXUS 2K26 Official Logo"
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 h-28 w-auto drop-shadow-[0_0_24px_rgba(4,210,253,0.45)] sm:h-36"
              />
            </div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="font-display text-xs tracking-[0.28em] text-[#9AD8F5] uppercase"
            >
              Department of Data Science · ANJAC
            </motion.p>

            {/* Progress bar */}
            <div className="mt-6 w-64 sm:w-80">
              <div className="mb-2 flex items-center justify-between font-mono text-xs text-slate-300">
                <span className="truncate text-[#40F0FF]">{PHASES[phaseIdx]}</span>
                <span className="font-semibold text-white">{progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-cyan-400/20">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] shadow-[0_0_16px_rgba(4,210,253,0.8)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-3 font-mono text-[11px] tracking-widest text-slate-400">
                {SYMPOSIUM_INFO.dateDisplay.toUpperCase()}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
