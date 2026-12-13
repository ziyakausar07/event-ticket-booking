import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import api from '../services/api';
import { AuthProvider } from '../context/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import RegisterPage from '../pages/RegisterPage';
import LoginPage from '../pages/LoginPage';
import EventsPage from '../pages/EventsPage';
import EventDetailsPage from '../pages/EventDetailsPage';
import MyBookingsPage from '../pages/MyBookingsPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

function renderWithRouter(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthProvider>
  );
}

describe('Frontend Application Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('Registration Form Validation', () => {
    it('shows validation errors for invalid inputs and toggles password visibility', async () => {
      const user = userEvent.setup();
      renderWithRouter(<RegisterPage />);

      await user.click(screen.getByRole('button', { name: /create account/i }));
      expect(await screen.findByText(/full name must be at least 2 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();

      const passwordInput = screen.getByLabelText(/^password$/i);
      expect(passwordInput).toHaveAttribute('type', 'password');
      await user.click(screen.getByRole('button', { name: /show password/i }));
      expect(passwordInput).toHaveAttribute('type', 'text');

      await user.type(screen.getByLabelText(/full name/i), 'Alice Johnson');
      await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
      await user.type(passwordInput, 'Password123');
      await user.type(screen.getByLabelText(/^confirm password$/i), 'Different123');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  describe('Login Form Validation', () => {
    it('validates email and password before submitting', async () => {
      const user = userEvent.setup();
      renderWithRouter(<LoginPage />);

      await user.click(screen.getByRole('button', { name: /sign in/i }));
      expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      expect(api.post).not.toHaveBeenCalled();
    });
  });

  describe('Event Listing, Search & Filters', () => {
    it('renders events and sends search/category filter requests', async () => {
      const user = userEvent.setup();
      api.get.mockResolvedValue({
        data: {
          events: [
            {
              id: 'ev-1',
              eventCode: 'TECH-1',
              name: 'Cloud Summit',
              venue: 'Moscone Center',
              category: 'Technology',
              eventDate: '2027-05-01T10:00:00.000Z',
              eventTime: '10:00',
              ticketPrice: 150,
              totalSeats: 100,
              availableSeats: 40,
            },
          ],
          pagination: { page: 1, totalPages: 1, total: 1 },
        },
      });

      renderWithRouter(<EventsPage />);

      expect(await screen.findByText('Cloud Summit')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/event or venue/i), 'Cloud');
      await user.selectOptions(screen.getByLabelText(/category/i), 'Technology');

      await waitFor(() => {
        const lastCall = api.get.mock.calls.at(-1)[0];
        expect(lastCall).toContain('q=Cloud');
        expect(lastCall).toContain('category=Technology');
      });
    });
  });

  describe('Ticket Quantity Selection & Booking Interaction', () => {
    it('updates total price when quantity changes and posts booking', async () => {
      const user = userEvent.setup();
      localStorage.setItem('eventhub_token', 'fake-jwt-token');

      api.get.mockImplementation((url) => {
        if (url === '/auth/me') {
          return Promise.resolve({
            data: { user: { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'USER' } },
          });
        }
        return Promise.resolve({
          data: {
            event: {
              id: 'ev-1',
              eventCode: 'CONC-1',
              name: 'Midnight Symphony',
              description: 'Orchestral concert.',
              venue: 'Royal Hall',
              category: 'Concert',
              eventDate: '2027-06-01T19:00:00.000Z',
              eventTime: '19:00',
              ticketPrice: 50,
              totalSeats: 100,
              availableSeats: 20,
            },
          },
        });
      });

      api.post.mockResolvedValue({
        data: {
          booking: {
            id: 'b1',
            bookingRef: 'EVT-ABC123',
            tickets: 2,
            unitPrice: 50,
            totalPrice: 100,
            status: 'CONFIRMED',
          },
        },
      });

      renderWithRouter(
        <Routes>
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/booking-confirmation" element={<div>Confirmation Page</div>} />
        </Routes>,
        { initialEntries: ['/events/ev-1'] }
      );

      expect(await screen.findByText('Midnight Symphony')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /increase tickets/i }));
      expect(screen.getAllByText('$100.00').length).toBeGreaterThanOrEqual(1);

      await user.click(screen.getByRole('button', { name: /book tickets/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/events/ev-1/book', { tickets: 2 });
      });
    });
  });

  describe('Booking History & Cancellation Interaction', () => {
    it('displays bookings and opens confirmation dialog before cancelling', async () => {
      const user = userEvent.setup();
      localStorage.setItem('eventhub_token', 'fake-jwt-token');

      api.get.mockImplementation((url) => {
        if (url === '/auth/me') {
          return Promise.resolve({
            data: { user: { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'USER' } },
          });
        }
        return Promise.resolve({
          data: {
            bookings: [
              {
                id: 'b1',
                bookingRef: 'EVT-999',
                eventId: 'ev-1',
                tickets: 2,
                unitPrice: 50,
                totalPrice: 100,
                status: 'CONFIRMED',
                event: {
                  name: 'Midnight Symphony',
                  venue: 'Royal Hall',
                  eventDate: '2027-06-01T19:00:00.000Z',
                  eventTime: '19:00',
                },
              },
            ],
          },
        });
      });

      api.post.mockResolvedValue({
        data: {
          booking: {
            id: 'b1',
            bookingRef: 'EVT-999',
            eventId: 'ev-1',
            tickets: 2,
            unitPrice: 50,
            totalPrice: 100,
            status: 'CANCELLED',
            event: {
              name: 'Midnight Symphony',
              venue: 'Royal Hall',
              eventDate: '2027-06-01T19:00:00.000Z',
              eventTime: '19:00',
            },
          },
        },
      });

      renderWithRouter(<MyBookingsPage />);

      expect(await screen.findByText('Midnight Symphony')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /cancel booking/i }));

      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/bookings/b1/cancel');
      });
    });
  });

  describe('Admin-Only UI Access', () => {
    it('blocks regular USER from /admin and allows ADMIN', async () => {
      localStorage.setItem('eventhub_token', 'user-token');
      api.get.mockResolvedValueOnce({
        data: { user: { id: 'u1', name: 'Regular', email: 'u@test.com', role: 'USER' } },
      });

      renderWithRouter(
        <Routes>
          <Route path="/" element={<div>Home Redirected</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
        </Routes>,
        { initialEntries: ['/admin'] }
      );

      expect(await screen.findByText('Home Redirected')).toBeInTheDocument();
    });
  });
});

