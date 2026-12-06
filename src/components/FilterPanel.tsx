import type { DistanceFilter, Filters, PriceFilter, WhenFilter } from '../types';
import { CATEGORIES } from '../data/categories';
import { DEFAULT_FILTERS } from '../types';

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
  onClose: () => void;
  resultCount: number;
}

function Chip({ on, onClick, children, color }: { on: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button
      type="button"
      className={`chip ${on ? 'chip--on' : ''}`}
      style={color && on ? ({ '--chip': color } as React.CSSProperties) : undefined}
      aria-pressed={on}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const WHEN: [WhenFilter, string][] = [['any', 'Anytime'], ['today', 'Today'], ['weekend', 'Weekend'], ['week', 'Next 7 days']];
const PRICE: [PriceFilter, string][] = [['any', 'Any price'], ['free', 'Free'], ['paid', 'Paid']];
const DIST: [DistanceFilter, string][] = [['any', 'Anywhere'], ['5', '≤ 5 km'], ['15', '≤ 15 km']];

export default function FilterPanel({ filters, onChange, onClose, resultCount }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const toggleCat = (id: (typeof CATEGORIES)[number]['id']) =>
    set({ categories: filters.categories.includes(id) ? filters.categories.filter((c) => c !== id) : [...filters.categories, id] });

  return (
    <div className="filters" role="dialog" aria-label="Filters">
      <div className="filters__group">
        <h3>Category</h3>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <Chip key={c.id} on={filters.categories.includes(c.id)} onClick={() => toggleCat(c.id)} color={c.color}>
              <span aria-hidden>{c.emoji}</span> {c.label}
            </Chip>
          ))}
        </div>
      </div>
      <div className="filters__group">
        <h3>When</h3>
        <div className="chips">
          {WHEN.map(([v, l]) => <Chip key={v} on={filters.when === v} onClick={() => set({ when: v })}>{l}</Chip>)}
        </div>
      </div>
      <div className="filters__group">
        <h3>Price</h3>
        <div className="chips">
          {PRICE.map(([v, l]) => <Chip key={v} on={filters.price === v} onClick={() => set({ price: v })}>{l}</Chip>)}
        </div>
      </div>
      <div className="filters__group">
        <h3>Distance from city centre</h3>
        <div className="chips">
          {DIST.map(([v, l]) => <Chip key={v} on={filters.distance === v} onClick={() => set({ distance: v })}>{l}</Chip>)}
        </div>
      </div>
      <div className="filters__group">
        <h3>Curated</h3>
        <div className="chips">
          <Chip on={filters.highlightsOnly} onClick={() => set({ highlightsOnly: !filters.highlightsOnly })}>★ Highlights</Chip>
          <Chip on={filters.newOnly} onClick={() => set({ newOnly: !filters.newOnly })}>🆕 New listings</Chip>
        </div>
      </div>
      <div className="filters__actions">
        <button type="button" className="btn btn--ghost" onClick={() => onChange(DEFAULT_FILTERS)}>Reset</button>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Show {resultCount} {resultCount === 1 ? 'quest' : 'quests'}
        </button>
      </div>
    </div>
  );
}
