import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, User, CheckCircle2, AlertTriangle, ExternalLink, Sparkles } from 'lucide-react';
import { modalBackdrop, modalDialog } from '../../animations/variants';

export default function EventModal({ event, isSelected, onClose, onRegister }) {
  useEffect(() => {
    if (!event) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [event, onClose]);

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          key="event-modal-backdrop"
          variants={modalBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#010309]/85 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
        >
          <motion.div
            key={event.id}
            variants={modalDialog}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="dexus-glass relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event modal"
              className="absolute right-4 top-4 z-20 rounded-full border border-white/15 bg-[#070E23]/80 p-2 text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid md:grid-cols-5">
              {/* Left artwork panel */}
              <div className="relative flex flex-col items-center justify-center bg-[#070E23] p-6 md:col-span-2">
                <img
                  src={event.image}
                  onError={(e) => {
                    e.currentTarget.src = event.fallbackImage;
                  }}
                  alt={event.name}
                  className="max-h-56 w-full object-contain drop-shadow-[0_0_24px_rgba(4,210,253,0.3)] md:max-h-72"
                />

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {event.highlights?.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 font-mono text-[10px] text-[#9AD8F5]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right details panel */}
              <div className="flex flex-col justify-between p-6 sm:p-7 md:col-span-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 pr-8">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                      style={{
                        borderColor: `${event.accentColor}55`,
                        backgroundColor: `${event.accentColor}18`,
                        color: event.accentColor,
                      }}
                    >
                      {event.modeBadge.startsWith('Team') ? (
                        <Users className="h-3.5 w-3.5" />
                      ) : (
                        <User className="h-3.5 w-3.5" />
                      )}
                      {event.participationType}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                      {event.category}
                    </span>
                  </div>

                  <h2
                    id="event-modal-title"
                    className="mt-3 font-display text-2xl font-extrabold tracking-wide text-white sm:text-3xl"
                  >
                    {event.name}
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {event.shortDescription}
                  </p>

                  {event.topics?.length > 0 && (
                    <div className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-3.5 text-xs text-slate-200">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#40F0FF]">
                        Official Topics
                      </p>
                      <ol className="mt-2 list-inside list-decimal space-y-1 text-slate-200">
                        {event.topics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {event.topicsNote && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>{event.topicsNote}</span>
                    </div>
                  )}

                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-[#40F0FF]">
                      Official Rules &amp; Regulations
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {event.rules.map((rule, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: event.accentColor }}
                          />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400">
                    {event.teamSizeNote}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      onRegister?.(event);
                      onClose?.();
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-5 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(4,210,253,0.35)] transition hover:brightness-110"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isSelected ? 'Proceed to Registration' : `Register for ${event.name}`}
                  </button>

                  <Link
                    to={`/events/${event.id}`}
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-xs font-semibold text-[#9AD8F5] transition hover:bg-cyan-400/20 hover:text-white"
                  >
                    Full Page
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
