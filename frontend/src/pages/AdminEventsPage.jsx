import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Armchair, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { EVENT_CATEGORIES, formatCurrency, formatDate } from '../utils/formatters';

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  description: '',
  venue: '',
  category: 'Technology',
  eventDate: '',
  eventTime: '18:00',
  ticketPrice: '',
  totalSeats: '',
  imageUrl: '',
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState(10);
  const [addingSeats, setAddingSeats] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ includePast: 'true', limit: '50' });
      if (searchQ.trim()) params.set('q', searchQ.trim());
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      const res = await api.get(`/events/search?${params.toString()}`);
      setEvents(res.data.events || []);
    } catch {
      toast.error('Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [searchQ, categoryFilter]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      description: ev.description,
      venue: ev.venue,
      category: ev.category,
      eventDate: ev.eventDate ? new Date(ev.eventDate).toISOString().slice(0, 10) : '',
      eventTime: ev.eventTime,
      ticketPrice: String(ev.ticketPrice),
      totalSeats: String(ev.totalSeats),
      imageUrl: ev.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!form.eventCode.trim() || !form.name.trim() || !form.venue.trim() || !form.eventDate) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        venue: form.venue.trim(),
        eventDate: new Date(`${form.eventDate}T${form.eventTime}:00.000Z`).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        totalSeats: Number(form.totalSeats),
        imageUrl: form.imageUrl.trim() || undefined,
      };

      if (editingEvent) {
        await api.put(`/events/${editingEvent.id}`, payload);
        toast.success('Event updated successfully');
      } else {
        await api.post('/events', payload);
        toast.success('Event created successfully');
      }
      setModalOpen(false);
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/events/${deleteTarget.id}`);
      toast.success('Event deleted');
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete event.');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSeats = async (e) => {
    e.preventDefault();
    if (!seatsTarget) return;
    setAddingSeats(true);
    try {
      await api.post(`/events/${seatsTarget.id}/add-seats`, { seats: Number(seatsToAdd) });
      toast.success(`Added ${seatsToAdd} seats to ${seatsTarget.name}`);
      setSeatsTarget(null);
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add seats.');
    } finally {
      setAddingSeats(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Manage Events</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, delete, and adjust seat capacity across all events.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Create Event
        </button>
      </div>

      {/* Search & Filter */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search by name, venue, or event code..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Categories</option>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Events Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No events found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">{ev.eventCode}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{ev.name}</p>
                      <p className="text-xs text-slate-500">{ev.venue}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{ev.category}</td>
                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(ev.eventDate)} · {ev.eventTime}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {formatCurrency(ev.ticketPrice)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {ev.availableSeats} / {ev.totalSeats}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsTarget(ev);
                            setSeatsToAdd(10);
                          }}
                          title="Add seats"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Armchair className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          title="Edit event"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          title="Delete event"
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">Event Code *</label>
                <input
                  required
                  value={form.eventCode}
                  onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                  placeholder="EVT-2027-01"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Event Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Venue *</label>
                <input
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Event Date *</label>
                <input
                  required
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Event Time *</label>
                <input
                  required
                  type="time"
                  value={form.eventTime}
                  onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Ticket Price ($) *
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.ticketPrice}
                  onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Total Seats *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={form.totalSeats}
                  onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Image URL</label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingEvent ? 'Update Event' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatsTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">Add Seats</h3>
            <p className="mt-1 text-sm text-slate-500">
              Increase seat capacity for <strong>{seatsTarget.name}</strong>.
            </p>
            <form onSubmit={handleAddSeats} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Additional Seats
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatsTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {addingSeats ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        message={`Are you sure you want to delete "${deleteTarget?.name || ''}"? This cannot be undone.`}
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

