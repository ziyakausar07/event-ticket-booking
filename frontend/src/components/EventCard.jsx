import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import {
  CATEGORY_STYLES,
  FALLBACK_EVENT_IMAGE,
  formatCurrency,
  formatDate,
  isUpcomingEvent,
} from '../utils/formatters';

export default function EventCard({ event }) {
  const soldOut = event.availableSeats <= 0;
  const started = !isUpcomingEvent(event.eventDate);
  const lowSeats = !soldOut && !started && event.availableSeats <= 10;
  const badgeStyle = CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Other;

  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
    >
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={event.imageUrl || FALLBACK_EVENT_IMAGE}
          alt={event.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span
          className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
        >
          {event.category}
        </span>
        {soldOut && (
          <span className="absolute right-3 top-3 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            Sold Out
          </span>
        )}
        {lowSeats && (
          <span className="absolute right-3 top-3 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
            Only {event.availableSeats} left
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-600">
          <Calendar className="h-3.5 w-3.5" />
          <span>
            {formatDate(event.eventDate)} · {event.eventTime}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold text-slate-900 group-hover:text-indigo-600">
          {event.name}
        </h3>

        <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate">{event.venue}</span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-400">From</p>
            <p className="font-display text-lg font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Users className="h-3.5 w-3.5" />
              {event.availableSeats} seats
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                soldOut || started
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : 'bg-indigo-600 text-white group-hover:bg-indigo-700'
              }`}
            >
              {soldOut ? 'Sold Out' : started ? 'Started' : 'Book'}
              {!soldOut && !started && <ArrowRight className="h-3.5 w-3.5" />}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

