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

export async function registerForEvent(eventId, payload) {
  return apiFetch(`/api/events/${eventId}/register`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export const registerAttendee = registerForEvent;

export async function lookupTicket({ ticket_code, email }) {
  return apiFetch('/api/tickets/lookup', {
    method: 'POST',
    body: JSON.stringify({ ticket_code, email }),
  });
}

export async function cancelTicketByAttendee({ ticket_code, email }) {
  return apiFetch('/api/tickets/cancel', {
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
  return apiFetch('/api/staff/logout', {
    method: 'POST',
  });
}

export async function checkInTicket({ event_id, ticket_code }) {
  return apiFetch('/api/staff/checkin', {
    method: 'POST',
    body: JSON.stringify({ event_id, ticket_code }),
  });
}

export async function getEventAttendees(eventId, q = '') {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  return apiFetch(`/api/staff/events/${eventId}/attendees${query}`);
}

export async function getStaffEvents() {
  return apiFetch('/api/staff/events');
}

export async function createStaffEvent(payload) {
  return apiFetch('/api/staff/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateStaffEvent(eventId, payload) {
  return apiFetch(`/api/staff/events/${eventId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function promoteWaitlistAttendee(regId) {
  return apiFetch(`/api/staff/registrations/${regId}/promote`, {
    method: 'POST',
  });
}

export async function cancelRegistrationByStaff(regId) {
  return apiFetch(`/api/staff/registrations/${regId}/cancel`, {
    method: 'POST',
  });
}

export async function undoCheckIn(regId) {
  return apiFetch(`/api/staff/registrations/${regId}/undo-checkin`, {
    method: 'POST',
  });
}

export async function getAuditLogs() {
  return apiFetch('/api/staff/audit-logs');
}