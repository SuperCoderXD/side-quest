import { useCallback, useEffect, useMemo, useState } from 'react';
import MapView from './components/MapView';
import FilterPanel from './components/FilterPanel';
import EventSheet, { type SheetState } from './components/EventSheet';
import TourOverlay from './components/TourOverlay';
import WaitlistModal from './components/WaitlistModal';
import AdminPage from './components/AdminPage';
import { SAMPLE_EVENTS } from './data/events';
import { DEFAULT_FILTERS, type Filters } from './types';
import { activeFilterCount, selectEvents } from './lib/utils';

function useIsDesktop() {
  const q = '(min-width: 900px)';
  const [v, setV] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const h = () => setV(m.matches);
    m.addEventListener('change', h);
    return () => m.removeEventListener('change', h);
  }, []);
  return v;
}

export default function App() {
  if (window.location.pathname.startsWith('/admin')) {
    return <AdminPage />;
  }
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetState, setSheetState] = useState<SheetState>('collapsed');
  const [tourStep, setTourStep] = useState<number>(1);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const isDesktop = useIsDesktop();

  // Tour step side-effects & auto-advances
  useEffect(() => {
    if (tourStep === 4 && selectedId) {
      setTourStep(5);
    }
  }, [tourStep, selectedId]);

  useEffect(() => {
    if (tourStep === 5) {
      setSheetState('expanded');
    } else if (tourStep === 6) {
      setSelectedId(null);
      setQuery('');
    } else if (tourStep === 7) {
      setSheetState('collapsed');
    }
  }, [tourStep]);

  const finishTour = () => {
    setTourStep(-1);
    setWaitlistOpen(true);
  };
  const skipTour = () => {
    setTourStep(-1);
    setFilters(DEFAULT_FILTERS);
    setQuery('');
  };
  const replayTour = () => {
    setSelectedId(null);
    setQuery('');
    setFilters(DEFAULT_FILTERS);
    setTourStep(1);
  };

  const events = useMemo(() => selectEvents(SAMPLE_EVENTS, query, filters), [query, filters]);
  const index = events.findIndex((e) => e.id === selectedId);
  const selected = index >= 0 ? events[index] : null;
  const highlights = useMemo(() => events.filter((e) => e.featured), [events]);
  const filterCount = activeFilterCount(filters);

  // If the selected event is filtered out, dismiss its card (map stays put).
  useEffect(() => {
    if (selectedId && index < 0) setSelectedId(null);
  }, [selectedId, index]);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    setFiltersOpen(false);
  }, []);

  // Next/prev wrap around the whole filtered collection, not the viewport.
  const step = useCallback(
    (dir: 1 | -1) => {
      if (events.length === 0) return;
      const i = events.findIndex((e) => e.id === selectedId);
      const next = events[(i + dir + events.length) % events.length];
      setSelectedId(next.id);
    },
    [events, selectedId],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        if (filtersOpen) setFiltersOpen(false);
        else setSelectedId(null);
      } else if (selectedId && e.key === 'ArrowRight') step(1);
      else if (selectedId && e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtersOpen, selectedId, step]);

  return (
    <div className="app">
      <MapView
        events={events}
        selectedId={selectedId}
        pulseId={tourStep === 4 ? 'e21' : null}
        onSelect={select}
        onUserPan={() => {
          if (tourStep === 3) setTourStep(4);
        }}
        bottomSheet={!isDesktop}
      />

      <header className="topbar">
        <div className="searchrow">
          <div className="brand" aria-label="Side Quest">⭐</div>
          <label className="search">
            <span aria-hidden>🔍</span>
            <input
              type="search"
              placeholder="Search events, artists, places…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search events"
            />
            {query && (
              <button type="button" className="search__clear" onClick={() => setQuery('')} aria-label="Clear search">✕</button>
            )}
            <button
              type="button"
              className="search__go"
              onClick={() => {
                if (tourStep === 6) setTourStep(6.5);
              }}
            >
              Search
            </button>
          </label>
          <button
            type="button"
            className={`filterbtn ${filterCount ? 'filterbtn--on' : ''}`}
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
          >
            Filters{filterCount ? <span className="badge">{filterCount}</span> : null}
          </button>
        </div>

        {filtersOpen && (
          <FilterPanel filters={filters} onChange={setFilters} onClose={() => setFiltersOpen(false)} resultCount={events.length} />
        )}

        {!filtersOpen && !selected && highlights.length > 0 && (
          <div className="highlights" aria-label="Highlights">
            <span className="highlights__label">★ Highlights</span>
            {highlights.map((h) => (
              <button key={h.id} className="chip chip--hl" onClick={() => select(h.id)}>{h.title}</button>
            ))}
          </div>
        )}
      </header>

      {events.length === 0 && (
        <div className="empty" role="status">
          <strong>No quests match.</strong>
          <button className="btn btn--ghost" onClick={() => { setQuery(''); setFilters(DEFAULT_FILTERS); }}>Clear search &amp; filters</button>
        </div>
      )}

      {selected && (
        <EventSheet
          event={selected}
          index={index}
          total={events.length}
          state={sheetState}
          onState={setSheetState}
          onPrev={() => step(-1)}
          onNext={step.bind(null, 1)}
          onClose={() => setSelectedId(null)}
          tourActive={tourStep > 0}
          onTourAttendComplete={() => setTourStep(9)}
        />
      )}

      <div className="fab-group">
        <button type="button" className="tour-fab" onClick={replayTour}>
          🎯 Tour
        </button>
        <button type="button" className="waitlist-fab" onClick={() => setWaitlistOpen(true)}>
          ✨ Join Waitlist
        </button>
      </div>

      <TourOverlay step={tourStep} onStep={setTourStep} onFinish={finishTour} onSkip={skipTour} />
      <WaitlistModal open={waitlistOpen} onClose={() => setWaitlistOpen(false)} />
    </div>
  );
}
