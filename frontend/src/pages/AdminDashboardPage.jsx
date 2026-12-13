import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Ticket,
  Users,
  DollarSign,
  BarChart3,
  Plus,
} from 'lucide-react';
import api from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load admin metrics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      </div>
    );
  }

  const { summary, recentBookings, eventStats } = data;

  const cards = [
    { label: 'Total Events', value: summary.totalEvents, icon: Calendar, color: 'text-indigo-600' },
    { label: 'Total Bookings', value: summary.totalBookings, icon: BarChart3, color: 'text-blue-600' },
    { label: 'Registered Users', value: summary.totalUsers, icon: Users, color: 'text-purple-600' },
    { label: 'Tickets Sold', value: summary.ticketsSold, icon: Ticket, color: 'text-amber-600' },
    {
      label: 'Confirmed Revenue',
      value: formatCurrency(summary.revenue),
      icon: DollarSign,
      color: 'text-emerald-600',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Platform metrics, ticket sales, and recent booking activity.
          </p>
        </div>
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Manage Events
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        {/* Recent Bookings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900">Recent Bookings</h2>
          {recentBookings.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No bookings recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase text-slate-400">
                    <th className="pb-2">Ref</th>
                    <th className="pb-2">User</th>
                    <th className="pb-2">Event</th>
                    <th className="pb-2">Qty</th>
                    <th className="pb-2">Total</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 font-mono text-xs text-slate-600">{b.bookingRef}</td>
                      <td className="py-3 text-slate-800">{b.user?.name}</td>
                      <td className="py-3 text-slate-600">{b.event?.name}</td>
                      <td className="py-3 text-slate-700">{b.tickets}</td>
                      <td className="py-3 font-medium text-slate-900">
                        {formatCurrency(b.totalPrice)}
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            b.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Event Statistics */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900">Event Occupancy</h2>
          {eventStats.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No events created yet.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {eventStats.map((ev) => (
                <div key={ev.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold text-slate-800">{ev.name}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {formatDate(ev.eventDate)}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      {ev.ticketsSold}/{ev.totalSeats} ({ev.occupancyRate}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${ev.occupancyRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

