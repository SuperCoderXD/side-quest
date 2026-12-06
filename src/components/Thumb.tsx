import type { SQEvent } from '../types';
import { CATEGORY_BY_ID } from '../data/categories';

/** Placeholder artwork until real event images exist (Stage 3). */
export default function Thumb({ event, large }: { event: SQEvent; large?: boolean }) {
  const cat = CATEGORY_BY_ID[event.category];
  return (
    <div
      className={`thumb ${large ? 'thumb--large' : ''}`}
      style={{ '--c': cat.color } as React.CSSProperties}
      aria-hidden
    >
      <span className="thumb__emoji">{event.icon ?? cat.emoji}</span>
    </div>
  );
}
