import type { Category, CategoryId } from '../types';

export const CATEGORIES: Category[] = [
  { id: 'music', label: 'Music', emoji: '🎵', color: '#FF4FA3' },
  { id: 'art', label: 'Art', emoji: '🎨', color: '#8B5CF6' },
  { id: 'culture', label: 'Culture', emoji: '🎭', color: '#FF8A3D' },
  { id: 'sports', label: 'Sports', emoji: '🏀', color: '#3DDC84' },
  { id: 'workshops', label: 'Workshops', emoji: '🛠️', color: '#FFD23F' },
  { id: 'learning', label: 'Learning', emoji: '📚', color: '#5CC8FF' },
  { id: 'community', label: 'Community', emoji: '🤝', color: '#FF6B6B' },
  { id: 'food', label: 'Food & experiences', emoji: '🍜', color: '#FF9F1C' },
  { id: 'tech', label: 'Tech & STEM', emoji: '🤖', color: '#2DD4BF' },
  { id: 'other', label: 'Other', emoji: '✨', color: '#B8B8C7' },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  Category
>;
