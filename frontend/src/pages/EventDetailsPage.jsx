import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Tag,
  Minus,
  Plus,
  Ticket,
  ArrowLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  CATEGORY_STYLES,
  FALLBACK_EVENT_IMAGE,
  formatCurrency,
  formatDate,
  isUpcomingEvent,
} from '../utils/formatters';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then((res) => {
        if (active) setEvent(res.data.event);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Event not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Event unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Events
        </Link>
      </div>
    );
  }

  const upcoming = isUpcomingEvent(event.eventDate);
  const soldOut = event.availableSeats <= 0;
  const maxSelectable = Math.max(1, event.availableSeats);
  const totalAmount = Number(event.ticketPrice) * tickets;

  const handleQuantityChange = (nextVal) => {
    const num = Number(nextVal);
    if (!Number.isInteger(num) || num < 1) {
      setTickets(1);
      return;
    }
    setTickets(Math.min(num, maxSelectable));
  };

  const handleBookTickets = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to book tickets');
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    setBookingLoading(true);
    try {
      const res = await api.post(`/events/${event.id}/book`, { tickets });
      toast.success('Tickets booked! Confirmation ready.');
      navigate('/booking-confirmation', {
        state: { booking: res.data.booking },
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed. Please try again.';
      toast.error(msg);
      // Refresh event seats in case another user booked concurrently
      try {
        const refreshed = await api.get(`/events/${event.id}`);
        setEvent(refreshed.data.event);
      } catch {
        // Ignore refresh error
      }
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Events
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Left: Event Info */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <img
              src={event.imageUrl || FALLBACK_EVENT_IMAGE}
              alt={event.name}
              className="h-72 w-full object-cover sm:h-96"
            />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Other
                  }`}
                >
                  {event.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  <Tag className="h-3 w-3" /> {event.eventCode}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold text-slate-900">
                {event.name}
              </h1>

              <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-medium text-slate-400">Date</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {formatDate(event.eventDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-medium text-slate-400">Start Time</p>
                    <p className="text-sm font-semibold text-slate-800">{event.eventTime}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-medium text-slate-400">Venue</p>
                    <p className="text-sm font-semibold text-slate-800">{event.venue}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-medium text-slate-400">Seat Availability</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {event.availableSeats} / {event.totalSeats} available
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="font-display text-lg font-bold text-slate-900">About this event</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {event.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Booking Card */}
        <div>
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Ticket Price
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-extrabold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </span>
              <span className="text-sm text-slate-500">/ ticket</span>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <label
                htmlFor="ticket-qty"
                className="block text-sm font-semibold text-slate-800"
              >
                Select Tickets
              </label>
              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={!upcoming || soldOut || tickets <= 1}
                  onClick={() => handleQuantityChange(tickets - 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-qty"
                  type="number"
                  min={1}
                  max={maxSelectable}
                  value={tickets}
                  disabled={!upcoming || soldOut}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  className="h-10 w-20 rounded-xl border border-slate-200 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={!upcoming || soldOut || tickets >= event.availableSeats}
                  onClick={() => handleQuantityChange(tickets + 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {tickets} × {formatCurrency(event.ticketPrice)}
                </span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={!upcoming || soldOut || bookingLoading}
              onClick={handleBookTickets}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Ticket className="h-4 w-4" />
              {!upcoming
                ? 'Event Has Started'
                : soldOut
                  ? 'Sold Out'
                  : bookingLoading
                    ? 'Confirming Reservation...'
                    : 'Book Tickets'}
            </button>

            <p className="mt-3 text-center text-xs text-slate-400">
              Free cancellation available anytime before the event starts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

