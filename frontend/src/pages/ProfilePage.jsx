import { useEffect, useState } from 'react';
import { User, Mail, Shield, Ticket, CheckCircle2, DollarSign } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function ProfilePage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/bookings/me')
      .then((res) => setBookings(res.data.bookings || []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, []);

  const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
  const totalTickets = confirmed.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmed.reduce((sum, b) => sum + Number(b.totalPrice), 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">Account Profile</h1>
      <p className="mt-1 text-sm text-slate-500">Your personal account details and activity.</p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">{user?.name}</h2>
              <p className="flex items-center gap-1.5 text-sm text-slate-500">
                <Mail className="h-4 w-4" /> {user?.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
            <Shield className="h-4 w-4 text-indigo-600" />
            Role: {user?.role}
          </div>
        </div>
        {user?.createdAt && (
          <p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-400">
            Member since {formatDate(user.createdAt)}
          </p>
        )}
      </div>

      <h2 className="mt-8 font-display text-xl font-bold text-slate-900">Booking Statistics</h2>
      {loading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Confirmed Bookings</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
              {confirmed.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Tickets Reserved</span>
              <Ticket className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
              {totalTickets}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Total Spent</span>
              <DollarSign className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
              {formatCurrency(totalSpent)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

