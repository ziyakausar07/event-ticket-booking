import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Calendar, MapPin, Ticket, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function BookingConfirmationPage() {
  const location = useLocation();
  const booking = location.state?.booking;

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">No booking selected</h1>
        <p className="mt-2 text-sm text-slate-500">
          View all your confirmed and past reservations in My Bookings.
        </p>
        <Link
          to="/my-bookings"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go to My Bookings <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <span className="mt-4 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {booking.status}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            Booking Confirmed!
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Booking Reference:{' '}
            <span className="font-mono font-semibold text-slate-800">{booking.bookingRef}</span>
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-100 bg-slate-50 p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">{booking.event?.name}</h2>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <span>
                {formatDate(booking.event?.eventDate)} · {booking.event?.eventTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-indigo-600" />
              <span>{booking.event?.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 text-indigo-600" />
              <span>
                {booking.tickets} Ticket{booking.tickets > 1 ? 's' : ''} (
                {formatCurrency(booking.unitPrice)} each)
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm font-medium text-slate-600">Total Amount Paid</span>
            <span className="font-display text-2xl font-extrabold text-slate-900">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/my-bookings"
            className="flex-1 rounded-xl bg-indigo-600 px-5 py-3 text-center text-sm font-semibold text-white hover:bg-indigo-700"
          >
            View My Bookings
          </Link>
          <Link
            to="/events"
            className="flex-1 rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Explore More Events
          </Link>
        </div>
      </div>
    </div>
  );
}

