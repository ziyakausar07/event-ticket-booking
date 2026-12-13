import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Ticket className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-bold text-slate-900">EventHub</span>
            </Link>
            <p className="mt-2 max-w-sm text-sm text-slate-500">
              Curated live experiences, conferences, concerts, and workshops with instant,
              concurrency-safe ticket reservations.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-slate-600">
            <Link to="/events" className="hover:text-indigo-600">
              Browse Events
            </Link>
            <Link to="/my-bookings" className="hover:text-indigo-600">
              My Bookings
            </Link>
            <Link to="/login" className="hover:text-indigo-600">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-indigo-600">
              Create Account
            </Link>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-400">
          © {new Date().getFullYear()} EventHub Ticketing Platform. Built with React, Express,
          Prisma & PostgreSQL.
        </div>
      </div>
    </footer>
  );
}

