export type CategoryId =
  | 'music' | 'art' | 'culture' | 'sports' | 'workshops'
  | 'learning' | 'community' | 'food' | 'tech' | 'other';

export interface Category {
  id: CategoryId;
  label: string;
  emoji: string;
  color: string;
}

export type AttendMethod = 'whatsapp' | 'tickets' | 'registration' | 'website' | 'walkin';

export interface Organizer {
  name: string;
  blurb: string;
}

/** Shape mirrors the planned `events` table so Stage 3 is a swap, not a rewrite. */
export interface SQEvent {
  id: string;
  title: string;
  short: string;
  description: string;
  category: CategoryId;
  icon?: string; // optional emoji override for the pin (e.g. skateboard under Sports)
  start: string; // ISO
  end?: string; // ISO
  venue: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  priceUGX: number; // 0 = free
  age?: string;
  expect: string[];
  bring?: string[];
  entry: string;
  attendMethod: AttendMethod;
  attendUrl?: string;
  organizer: Organizer;
  featured: boolean;
  curated: boolean; // founder-curated (no registered host)
  createdAt: string; // ISO
}

export type WhenFilter = 'any' | 'today' | 'weekend' | 'week';
export type PriceFilter = 'any' | 'free' | 'paid';
export type DistanceFilter = 'any' | '5' | '15';

export interface Filters {
  categories: CategoryId[];
  when: WhenFilter;
  price: PriceFilter;
  distance: DistanceFilter;
  highlightsOnly: boolean;
  newOnly: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  categories: [],
  when: 'any',
  price: 'any',
  distance: 'any',
  highlightsOnly: false,
  newOnly: false,
};
