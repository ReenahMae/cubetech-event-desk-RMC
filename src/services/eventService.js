async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw data;
  }
  return data;
}

export async function getEvents() {
  return apiFetch('/api/events');
}

export async function registerAttendee(eventId, { full_name, email, mobile }) {
  return apiFetch(`/api/events/${eventId}/register`, {
    method: 'POST',
    body: JSON.stringify({ full_name, email, mobile }),
  });
}

export async function lookupTicket({ ticket_code, email }) {
  return apiFetch('/api/tickets/lookup', {
    method: 'POST',
    body: JSON.stringify({ ticket_code, email }),
  });
}

export async function staffLogin({ username, password }) {
  return apiFetch('/api/staff/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function getStaffMe() {
  return apiFetch('/api/staff/me');
}

export async function staffLogout() {
  return apiFetch('/api/staff/logout', { method: 'POST' });
}

export async function checkInTicket({ event_id, ticket_code }) {
  return apiFetch('/api/staff/checkin', {
    method: 'POST',
    body: JSON.stringify({ event_id, ticket_code }),
  });
}

export async function getEventAttendees(eventId, query = '') {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  const qs = params.toString();
  return apiFetch(`/api/staff/events/${eventId}/attendees${qs ? `?${qs}` : ''}`);
}