import { useRef, useState } from 'react';
import type { SQEvent } from '../types';
import { CATEGORY_BY_ID } from '../data/categories';
import { ATTEND_LABEL, ATTEND_NOTE, formatDate, formatPrice, formatTimeRange, safeExternalUrl } from '../lib/utils';
import Thumb from './Thumb';

export type SheetState = 'collapsed' | 'expanded';

interface Props {
  event: SQEvent;
  index: number;
  total: number;
  state: SheetState;
  onState: (s: SheetState) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  tourActive?: boolean;
  onTourAttendComplete?: () => void;
}

export default function EventSheet({
  event,
  index,
  total,
  state,
  onState,
  onPrev,
  onNext,
  onClose,
  tourActive,
  onTourAttendComplete,
}: Props) {
  const cat = CATEGORY_BY_ID[event.category];
  const [attendOpen, setAttendOpen] = useState(false);
  const drag = useRef<{ y: number; captured: boolean } | null>(null);
  const [flip, setFlip] = useState(0); // bumps to retrigger the swap animation

  // Drag handle: up expands, down collapses (or dismisses from collapsed).
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, captured: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.captured) return;
    if (Math.abs(e.clientY - d.y) > 8) {
      d.captured = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.captured) return;
    const dy = e.clientY - d.y;
    if (dy < -40) onState('expanded');
    else if (dy > 40) (state === 'expanded' ? onState('collapsed') : onClose());
  };

  const go = (fn: () => void) => () => {
    setFlip((n) => n + 1);
    fn();
  };

  const url = safeExternalUrl(event.attendUrl);
  const canContinue = event.attendMethod === 'walkin' || url;

  return (
    <>
      <section className={`sheet sheet--${state}`} aria-label={`Event: ${event.title}`}>
        <div
          className="sheet__grab"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current = null)}
        >
          <div className="handle" aria-hidden />
          <div className="sheet__bar">
            <button className="icon-btn" onClick={go(onPrev)} aria-label="Previous event" disabled={total < 2}>‹</button>
            <span className="sheet__count" aria-live="polite">{index + 1} / {total}</span>
            <button className="icon-btn" onClick={go(onNext)} aria-label="Next event" disabled={total < 2}>›</button>
            <span className="sheet__spacer" />
            <button
              className="icon-btn icon-btn--sm"
              onClick={() => onState(state === 'expanded' ? 'collapsed' : 'expanded')}
              aria-label={state === 'expanded' ? 'Collapse details' : 'Expand details'}
            >
              {state === 'expanded' ? '⌄' : '⌃'}
            </button>
            <button className="icon-btn icon-btn--sm" onClick={onClose} aria-label="Close event">✕</button>
          </div>
        </div>

        <div className="sheet__body" key={`${event.id}-${flip}`}>
          {state === 'collapsed' ? (
            <button className="peek" onClick={() => onState('expanded')} aria-label="Show full details">
              <Thumb event={event} />
              <div className="peek__info">
                <span className="tag" style={{ '--c': cat.color } as React.CSSProperties}>{cat.emoji} {cat.label}</span>
                <h2 className="peek__title">{event.title}</h2>
                <p className="peek__meta">{formatDate(event.start)} · {formatTimeRange(event).split(' – ')[0]} · {event.area}</p>
              </div>
              <span className={`price ${event.priceUGX === 0 ? 'price--free' : ''}`}>{formatPrice(event.priceUGX)}</span>
            </button>
          ) : (
            <div className="detail">
              <Thumb event={event} large />
              <span className="tag" style={{ '--c': cat.color } as React.CSSProperties}>{cat.emoji} {cat.label}</span>
              <h2 className="detail__title">{event.title}</h2>
              <p className="detail__short">{event.short}</p>

              <dl className="facts">
                <div><dt>When</dt><dd>{formatDate(event.start)}<br />{formatTimeRange(event)}</dd></div>
                <div><dt>Where</dt><dd>{event.venue}<br />{event.address}</dd></div>
                <div><dt>Price</dt><dd className={event.priceUGX === 0 ? 'free' : ''}>{formatPrice(event.priceUGX)}</dd></div>
                {event.age && <div><dt>Age</dt><dd>{event.age}</dd></div>}
              </dl>

              <h3>About</h3>
              <p>{event.description}</p>

              <h3>What to expect</h3>
              <ul>{event.expect.map((x) => <li key={x}>{x}</li>)}</ul>

              {event.bring && (<><h3>What to bring</h3><ul>{event.bring.map((x) => <li key={x}>{x}</li>)}</ul></>)}

              <h3>How to get in</h3>
              <p>{event.entry}</p>

              <h3>Organizer</h3>
              <div className="organizer">
                <strong>{event.organizer.name}</strong>
                <p>{event.organizer.blurb}</p>
              </div>
            </div>
          )}
        </div>

        {state === 'expanded' && (
          <div className="sheet__cta">
            <button className="btn btn--primary btn--block" onClick={() => setAttendOpen(true)}>ATTEND</button>
          </div>
        )}
      </section>

      {attendOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Attendance instructions" onClick={() => setAttendOpen(false)}>
          <div className="modal__card" onClick={(e) => e.stopPropagation()}>
            <h3>Before you go</h3>
            <p className="modal__event">{event.title}</p>
            <p>{event.entry}</p>
            <p className="modal__note">{ATTEND_NOTE[event.attendMethod]}</p>
            {event.attendMethod !== 'walkin' && url && (
              <p className="modal__note">You will leave Side Quest and open <strong>{new URL(url).hostname}</strong>.</p>
            )}
            <div className="modal__actions">
              <button className="btn btn--ghost" onClick={() => setAttendOpen(false)}>Back</button>
              {canContinue && (
                tourActive ? (
                  <button
                    className="btn btn--primary modal__attend-go"
                    onClick={() => {
                      setAttendOpen(false);
                      onTourAttendComplete?.();
                    }}
                  >
                    {ATTEND_LABEL[event.attendMethod]} ↗
                  </button>
                ) : event.attendMethod === 'walkin' || !url ? (
                  <a
                    className="btn btn--primary"
                    href="https://wa.me/256700123456"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setAttendOpen(false)}
                  >
                    {ATTEND_LABEL.walkin} ↗
                  </a>
                ) : (
                  <a className="btn btn--primary" href={url} target="_blank" rel="noopener noreferrer" onClick={() => setAttendOpen(false)}>
                    {ATTEND_LABEL[event.attendMethod]} ↗
                  </a>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
