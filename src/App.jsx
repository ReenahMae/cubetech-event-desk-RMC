import React, { useEffect, useState } from 'react';
import { getEvents, getStaffMe, staffLogout } from './services/eventService.js';
import Navbar from './components/common/Navbar.jsx';
import Footer from './components/common/Footer.jsx';
import EventsView from './components/events/EventsView.jsx';
import EventDetailsModal from './components/events/EventDetailsModal.jsx';
import RegistrationModal from './components/events/RegistrationModal.jsx';
import TicketView from './components/tickets/TicketView.jsx';
import FindTicketView from './components/tickets/FindTicketView.jsx';
import StaffLoginView from './components/staff/StaffLoginView.jsx';
import StaffCheckInView from './components/staff/StaffCheckInView.jsx';
import StaffAttendeesView from './components/staff/StaffAttendeesView.jsx';

export default function App() {
  const [view, setView] = useState(() => {
    const p = window.location.pathname;
    if (p === '/staff/login') return 'staff-login';
    if (p === '/staff' || p === '/staff/checkin') return 'staff-checkin';
    if (p === '/staff/attendees') return 'staff-attendees';
    if (p === '/lookup') return 'lookup';
    return 'events';
  });

  const [events, setEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState('');
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [detailEvent, setDetailEvent] = useState(null);
  const [registerEvent, setRegisterEvent] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);

  const [staffUser, setStaffUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const navigate = (nextView, path) => {
    setView(nextView);
    if (path && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
  };

  const loadEvents = async () => {
    try {
      const data = await getEvents();
      setEvents(data);
    } finally {
      setLoadingEvents(false);
    }
  };

  const checkStaffSession = async () => {
    try {
      const data = await getStaffMe();
      setStaffUser(data.user);
    } catch {
      setStaffUser(null);
      if (
        window.location.pathname.startsWith('/staff') &&
        window.location.pathname !== '/staff/login'
      ) {
        navigate('staff-login', '/staff/login');
      }
    } finally {
      setCheckingAuth(false);
    }
  };

  useEffect(() => {
    loadEvents();
    checkStaffSession();
  }, []);

  const handleStaffLogout = async () => {
    await staffLogout();
    setStaffUser(null);
    navigate('events', '/');
  };

  const isStaffView = view === 'staff-checkin' || view === 'staff-attendees';

  useEffect(() => {
    if (!checkingAuth && isStaffView && !staffUser) {
      navigate('staff-login', '/staff/login');
    }
  }, [checkingAuth, isStaffView, staffUser]);

  const filteredEvents = events.filter((ev) => {
    const q = eventSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q) ||
      ev.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <div>
        <Navbar
          view={view}
          isStaffView={isStaffView}
          staffUser={staffUser}
          navigate={navigate}
          onLogout={handleStaffLogout}
        />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {view === 'events' && (
            <EventsView
              events={filteredEvents}
              loading={loadingEvents}
              search={eventSearch}
              onSearch={setEventSearch}
              onOpenDetails={setDetailEvent}
              onOpenRegister={setRegisterEvent}
            />
          )}

          {view === 'ticket' && activeTicket && (
            <TicketView
              ticket={activeTicket}
              onBack={() => navigate('events', '/')}
              onFindAnother={() => navigate('lookup', '/lookup')}
            />
          )}

          {view === 'lookup' && (
            <FindTicketView
              onBack={() => navigate('events', '/')}
              onTicketFound={(ticket) => {
                setActiveTicket(ticket);
                navigate('ticket', '/ticket');
              }}
            />
          )}

          {view === 'staff-login' && (
            <StaffLoginView
              onBack={() => navigate('events', '/')}
              onLoggedIn={(user) => {
                setStaffUser(user);
                navigate('staff-checkin', '/staff/checkin');
              }}
            />
          )}

          {view === 'staff-checkin' && staffUser && (
            <StaffCheckInView events={events} staffUser={staffUser} />
          )}

          {view === 'staff-attendees' && staffUser && <StaffAttendeesView events={events} />}
        </main>
      </div>

      <Footer />

      {detailEvent && (
        <EventDetailsModal
          event={detailEvent}
          onClose={() => setDetailEvent(null)}
          onProceedToRegister={(ev) => {
            setDetailEvent(null);
            setRegisterEvent(ev);
          }}
        />
      )}

      {registerEvent && (
        <RegistrationModal
          event={registerEvent}
          onClose={() => setRegisterEvent(null)}
          onSuccess={(ticket) => {
            setRegisterEvent(null);
            setActiveTicket(ticket);
            loadEvents();
            navigate('ticket', '/ticket');
          }}
        />
      )}
    </div>
  );
}