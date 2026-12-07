import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Users,
  User,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { SYMPOSIUM_INFO } from '../../data/symposiumData';
import { useEvents } from '../../hooks/useEvents';
import { fadeUp } from '../../animations/variants';

export default function EventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { events, loading } = useEvents();

  const event = useMemo(
    () => events.find((ev) => ev.id === eventId) || events[0] || null,
    [events, eventId]
  );

  const otherEvents = useMemo(
    () => (event ? events.filter((ev) => ev.id !== event.id).slice(0, 3) : []),
    [events, event]
  );

  if (loading) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-32">
        <div className="h-96 animate-pulse rounded-3xl bg-white/10" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-32 text-center">
        <div className="dexus-glass mx-auto max-w-xl rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-300">
            This event is not available or events have not been initialized in Firestore yet.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-sm font-bold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dexus-container relative z-10 pb-20 pt-28 lg:pt-32">
      <Link
        to="/#events"
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-white lg:text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Events
      </Link>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="dexus-glass mt-6 overflow-hidden rounded-3xl"
      >
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center bg-[#070E23] p-8 lg:col-span-5 lg:p-12">
            <img
              src={event.image}
              onError={(e) => {
                e.currentTarget.src = event.fallbackImage;
              }}
              alt={event.name}
              className="max-h-72 w-full object-contain drop-shadow-[0_0_28px_rgba(4,210,253,0.35)] lg:max-h-96"
            />
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {event.highlights?.map((h) => (
                <span
                  key={h}
                  className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-mono text-xs text-[#9AD8F5]"
                >
                  {h}
                </span>
              ))}
            </div>
          </div>

          <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold lg:text-sm"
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
              <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-300 lg:text-sm">
                {event.category}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3.5 py-1.5 text-xs text-[#40F0FF] lg:text-sm">
                <Calendar className="h-3.5 w-3.5" />
                {SYMPOSIUM_INFO.dateDisplay}
              </span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-black text-white sm:text-4xl lg:text-5xl">
              {event.name}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-300 lg:text-lg">
              {event.shortDescription}
            </p>

            {event.topics?.length > 0 && (
              <div className="mt-6 rounded-2xl border border-cyan-400/30 bg-cyan-400/5 p-4 text-xs text-slate-200 lg:text-sm">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#40F0FF]">
                  Official Topics
                </p>
                <ol className="mt-2 list-inside list-decimal space-y-1.5 text-slate-200">
                  {event.topics.map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ol>
              </div>
            )}

            {event.topicsNote && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs text-amber-200 lg:text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{event.topicsNote}</span>
              </div>
            )}

            <div className="mt-8">
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#40F0FF] lg:text-sm">
                Official Rules &amp; Regulations
              </h2>
              <ul className="mt-4 space-y-3">
                {event.rules.map((rule, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-200 lg:text-base">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0"
                      style={{ color: event.accentColor }}
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
              <button
                type="button"
                onClick={() => navigate(`/register?event=${event.id}`)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-8 py-4 font-display text-sm font-bold text-white shadow-glow-cyan transition hover:brightness-110 lg:text-base"
              >
                <Sparkles className="h-4 w-4" />
                Register for {event.name} (₹200)
              </button>
              <p className="text-xs text-slate-400 lg:text-sm">{event.teamSizeNote}</p>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="mt-14">
        <h3 className="font-display text-lg font-bold text-white lg:text-2xl">Explore Other Arenas</h3>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          {otherEvents.map((ev) => (
            <Link
              key={ev.id}
              to={`/events/${ev.id}`}
              className="dexus-glass flex items-center gap-4 rounded-2xl p-4 transition hover:border-cyan-400/50"
            >
              <img
                src={ev.image}
                onError={(e) => {
                  e.currentTarget.src = ev.fallbackImage;
                }}
                alt={ev.name}
                className="h-16 w-20 rounded-xl bg-[#070E23] object-contain p-1"
              />
              <div>
                <div className="font-display text-sm font-bold text-white lg:text-base">{ev.name}</div>
                <div className="text-xs text-slate-400">{ev.modeBadge}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
