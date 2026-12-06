import type { AttendMethod, Filters, SQEvent } from '../types';
import { CATEGORY_BY_ID } from '../data/categories';

export const KAMPALA_CENTER: [number, number] = [0.3136, 32.5811];

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatTimeRange(e: SQEvent): string {
  return e.end ? `${formatTime(e.start)} – ${formatTime(e.end)}` : formatTime(e.start);
}

export function formatPrice(ugx: number): string {
  return ugx === 0 ? 'FREE' : `UGX ${ugx.toLocaleString('en-US')}`;
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function matchesWhen(e: SQEvent, when: Filters['when'], now: Date): boolean {
  if (when === 'any') return true;
  const s = new Date(e.start);
  const today = startOfDay(now);
  const day = startOfDay(s);
  const diff = Math.round((day.getTime() - today.getTime()) / 86400000);
  if (when === 'today') return diff === 0;
  if (when === 'week') return diff >= 0 && diff < 7;
  // weekend: Sat/Sun of this week (or the current weekend if it is already Sat/Sun)
  const dow = s.getDay();
  return (dow === 0 || dow === 6) && diff >= 0 && diff < 7;
}

function matchesQuery(e: SQEvent, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const cat = CATEGORY_BY_ID[e.category];
  const hay = [
    e.title, e.short, e.description, e.venue, e.area, e.organizer.name,
    cat.label, ...e.expect,
  ].join(' ').toLowerCase();
  return needle.split(/\s+/).every((t) => hay.includes(t));
}

/** The "browse collection": the same list drives pins, prev/next and the result count. */
export function selectEvents(all: SQEvent[], query: string, f: Filters, now = new Date()): SQEvent[] {
  return all
    .filter((e) => matchesQuery(e, query))
    .filter((e) => f.categories.length === 0 || f.categories.includes(e.category))
    .filter((e) => matchesWhen(e, f.when, now))
    .filter((e) => (f.price === 'any' ? true : f.price === 'free' ? e.priceUGX === 0 : e.priceUGX > 0))
    .filter((e) =>
      f.distance === 'any'
        ? true
        : distanceKm(KAMPALA_CENTER[0], KAMPALA_CENTER[1], e.lat, e.lng) <= Number(f.distance),
    )
    .filter((e) => !f.highlightsOnly || e.featured)
    .filter((e) => !f.newOnly || now.getTime() - new Date(e.createdAt).getTime() < 14 * 86400000)
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function activeFilterCount(f: Filters): number {
  return (
    (f.categories.length ? 1 : 0) +
    (f.when !== 'any' ? 1 : 0) +
    (f.price !== 'any' ? 1 : 0) +
    (f.distance !== 'any' ? 1 : 0) +
    (f.highlightsOnly ? 1 : 0) +
    (f.newOnly ? 1 : 0)
  );
}

/** Only http(s) links may leave the app. Anything else (javascript:, data:) is rejected. */
export function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export const ATTEND_LABEL: Record<AttendMethod, string> = {
  whatsapp: "Go to organizer's WhatsApp",
  tickets: 'Grab tickets',
  registration: "Go to organizer's form",
  website: "Go to organizer's page",
  walkin: "Go to organizer's WhatsApp",
};

export const ATTEND_NOTE: Record<AttendMethod, string> = {
  whatsapp: 'WhatsApp Cassie (+256 700 123 456) for the gate pin & further instructions.',
  tickets: 'Tickets are sold directly via the organizer’s link — no hidden Side Quest fees.',
  registration: 'Fill in the organizer’s quick RSVP form so they know you’re pulling up.',
  website: 'Head to the organizer’s page for full lineups, updates, and directions.',
  walkin: 'Free walk-in! WhatsApp Cassie (+256 700 123 456) if you need directions or gate info.',
};
