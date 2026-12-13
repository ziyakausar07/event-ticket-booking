import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatCurrency, formatDate, isUpcomingEvent } from '../utils/formatters';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings/me');
      setBookings(res.data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const upcomingBookings = bookings.filter(
    (b) => b.status === 'CONFIRMED' && isUpcomingEvent(b.event?.eventDate)
  );
  const pastBookings = bookings.filter(
    (b) => b.status === 'CONFIRMED' && !isUpcomingEvent(b.event?.eventDate)
  );
  const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED');

  const tabs = [
    { key: 'upcoming', label: 'Upcoming', items: upcomingBookings },
    { key: 'past', label: 'Past', items: pastBookings },
    { key: 'cancelled', label: 'Cancelled', items: cancelledBookings },
  ];

  const currentList = tabs.find((t) => t.key === activeTab)?.items || [];

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.post(`/bookings/${cancelTarget.id}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b.id === cancelTarget.id ? res.data.booking : b))
      );
      toast.success('Booking cancelled and seats restored.');
      setCancelTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your upcoming tickets, review past events, and view cancelled reservations.
        </p>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === tab.key
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label} ({tab.items.length})
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : currentList.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-800">
            No {activeTab} bookings
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {activeTab === 'upcoming'
              ? 'Discover upcoming events and reserve your seats.'
              : `You have no ${activeTab} bookings right now.`}
          </p>
          {activeTab === 'upcoming' && (
            <Link
              to="/events"
              className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Explore Events
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {currentList.map((booking) => {
            const canCancel =
              booking.status === 'CONFIRMED' && isUpcomingEvent(booking.event?.eventDate);

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {booking.bookingRef}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <Link
                    to={`/events/${booking.eventId}`}
                    className="block font-display text-lg font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {booking.event?.name}
                  </Link>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                      {formatDate(booking.event?.eventDate)} · {booking.event?.eventTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                      {booking.event?.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Ticket className="h-3.5 w-3.5 text-indigo-500" />
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">Total</p>
                    <p className="font-display text-lg font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        message={`Are you sure you want to cancel your ${cancelTarget?.tickets || ''} ticket(s) for "${cancelTarget?.event?.name || ''}"? Your seats will be released immediately.`}
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

