import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import EventCard from '../components/EventCard';
import { EVENT_CATEGORIES } from '../utils/formatters';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || 'All',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'date_asc',
    page: Number(searchParams.get('page')) || 1,
  });

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEvents = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeFilters.q.trim()) params.set('q', activeFilters.q.trim());
      if (activeFilters.category && activeFilters.category !== 'All') {
        params.set('category', activeFilters.category);
      }
      if (activeFilters.startDate) params.set('startDate', activeFilters.startDate);
      if (activeFilters.endDate) params.set('endDate', activeFilters.endDate);
      if (activeFilters.minPrice !== '') params.set('minPrice', activeFilters.minPrice);
      if (activeFilters.maxPrice !== '') params.set('maxPrice', activeFilters.maxPrice);
      params.set('sort', activeFilters.sort);
      params.set('page', String(activeFilters.page));
      params.set('limit', '9');

      const res = await api.get(`/events/search?${params.toString()}`);
      setEvents(res.data.events || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(filters);
  }, [filters, fetchEvents]);

  const updateFilter = (patch) => {
    const next = { ...filters, ...patch, page: patch.page ?? 1 };
    setFilters(next);

    const nextParams = new URLSearchParams();
    if (next.q) nextParams.set('q', next.q);
    if (next.category !== 'All') nextParams.set('category', next.category);
    if (next.startDate) nextParams.set('startDate', next.startDate);
    if (next.endDate) nextParams.set('endDate', next.endDate);
    if (next.minPrice) nextParams.set('minPrice', next.minPrice);
    if (next.maxPrice) nextParams.set('maxPrice', next.maxPrice);
    if (next.sort !== 'date_asc') nextParams.set('sort', next.sort);
    if (next.page > 1) nextParams.set('page', String(next.page));
    setSearchParams(nextParams, { replace: true });
  };

  const resetFilters = () => {
    const cleared = {
      q: '',
      category: 'All',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
      sort: 'date_asc',
      page: 1,
    };
    setFilters(cleared);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Explore Events</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse {pagination.total} upcoming event{pagination.total === 1 ? '' : 's'} by category,
            date, and price.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-medium text-slate-500">
            Sort by:
          </label>
          <select
            id="sort-select"
            value={filters.sort}
            onChange={(e) => updateFilter({ sort: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="date_asc">Date: Soonest first</option>
            <option value="date_desc">Date: Latest first</option>
            <option value="price_asc">Price: Low to high</option>
            <option value="price_desc">Price: High to low</option>
          </select>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            Search & Filters
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label htmlFor="search-input" className="block text-xs font-medium text-slate-500">
              Event or venue
            </label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="search-input"
                type="text"
                value={filters.q}
                onChange={(e) => updateFilter({ q: e.target.value })}
                placeholder="Search name or venue..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="category-filter" className="block text-xs font-medium text-slate-500">
              Category
            </label>
            <select
              id="category-filter"
              value={filters.category}
              onChange={(e) => updateFilter({ category: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="start-date" className="block text-xs font-medium text-slate-500">
              From date
            </label>
            <input
              id="start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => updateFilter({ startDate: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="min-price" className="block text-xs font-medium text-slate-500">
              Min price ($)
            </label>
            <input
              id="min-price"
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={(e) => updateFilter({ minPrice: e.target.value })}
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="max-price" className="block text-xs font-medium text-slate-500">
              Max price ($)
            </label>
            <input
              id="max-price"
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => updateFilter({ maxPrice: e.target.value })}
              placeholder="500"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-800">No matching events</p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search keywords, category, or price range.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateFilter({ page: pagination.page - 1 })}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-sm font-medium text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateFilter({ page: pagination.page + 1 })}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

