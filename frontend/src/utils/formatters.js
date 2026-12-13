export const EVENT_CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Workshop',
  'Technology',
  'Other',
];

export const CATEGORY_STYLES = {
  Concert: 'bg-purple-50 text-purple-700 border-purple-200',
  Conference: 'bg-blue-50 text-blue-700 border-blue-200',
  Sports: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Theatre: 'bg-rose-50 text-rose-700 border-rose-200',
  Workshop: 'bg-amber-50 text-amber-700 border-amber-200',
  Technology: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Other: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const FALLBACK_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80';

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(amount || 0));
}

export function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function isUpcomingEvent(eventDate) {
  return new Date(eventDate) > new Date();
}

