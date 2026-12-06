import site from '../data/site.json';

export { site };
export const directionsUrl = 'https://www.google.com/maps/search/?api=1&query=Industry%20Bar%2C%20101%20SE%201st%20St%2C%20Evansville%2C%20IN%2047708';
export function urlPath(path = '/') {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : base + '/'}${path.replace(/^\/+/, '')}`;
}
export function isPreview() {
  return import.meta.env.PUBLIC_ALLOW_INDEXING !== 'true';
}
export function upcomingEvents(events, now = new Date()) {
  return events.filter(event => event.published && new Date(event.end_at ?? event.start_at) >= now)
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
}
export function eventDate(iso, options = { month:'long', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit' }) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', ...options }).format(new Date(iso));
}
