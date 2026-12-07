import { useEffect, useRef, useState } from 'react';

export interface TourProps {
  /** -1 = closed, 1..9 (and 6.5, 7.5, 8.5) = active step */
  step: number;
  onStep: (step: number) => void;
  onFinish: () => void;
  onSkip: () => void;
}

const SEARCH_INPUT = '.search input';
const SEARCH_BUTTON = '.search__go';
const SEARCH_TEXT = 'music';
const TYPE_DELAY = 520;

interface StepConfig {
  id: number;
  title: string;
  body: string;
  selector?: string;
  cta?: string;
  nextStep?: number;
  center?: boolean;
  glowMap?: boolean;
  /** Keep the entire screen bright & interactive (no dark 9999px spotlight cutout) */
  noSpotlight?: boolean;
  block?: boolean;
  hand?: 'point' | 'drag' | 'scroll';
  advanceOn?: string;
  advanceDelay?: number;
}

const STEPS: StepConfig[] = [
  {
    id: 1,
    title: 'Your city has sidequests EVERYWHERE and you just don’t know it 😄!',
    body: 'Underground shows, skate jams, pop-ups… hiding in plain sight.',
    cta: 'Show me',
    nextStep: 2,
    block: true,
  },
  {
    id: 2,
    title: 'Something for everybody ✨',
    body: 'Whether you like music, art, robot battles or skating, there’s something for everybody!',
    selector: '.map',
    glowMap: true,
    cta: 'Explore',
    nextStep: 3,
    block: true,
  },
  {
    id: 3,
    title: 'Go on, explore 👆',
    body: 'Drag the map around, pinch or scroll to zoom. Take your time.',
    cta: 'Next →',
    nextStep: 4,
    hand: 'drag',
  },
  {
    id: 4,
    title: 'Ooh, someone’s throwing a robot battle 👀',
    body: 'Tap the pulsing 🤖 pin to peek inside.',
    selector: '.pin--pulse',
    nextStep: 5,
    hand: 'point',
    advanceOn: '.pin-wrap',
  },
  {
    id: 5,
    title: 'The full story 📖',
    body: 'Who, when, how much, and what to bring. Swipe up or hit Next for more.',
    selector: '.sheet',
    cta: 'Next →',
    nextStep: 6,
  },
  {
    id: 6,
    title: 'Now the magic ✨',
    body: 'You can search anything — artists, vibes, neighborhoods. Hit Search!',
    selector: '.search',
    nextStep: 6.5,
    hand: 'point',
    advanceOn: '.search__go',
  },
  {
    id: 6.5,
    title: 'This looks fun, tap it! 🎛️',
    body: 'The map flew to a match. Tap the pulsing pin to open it.',
    selector: '.pin-wrap',
    nextStep: 7,
    hand: 'point',
    advanceOn: '.pin-wrap',
    advanceDelay: 2800,
  },
  {
    id: 7,
    title: 'Here’s the event card 👀',
    body: 'Not feeling this one? Tap Next (›) to browse through another one.',
    selector: '.sheet__bar button[aria-label="Next event"]',
    noSpotlight: true,
    nextStep: 7.5,
    hand: 'point',
    advanceOn: '.sheet__bar button[aria-label="Next event"]',
    advanceDelay: 1100,
  },
  {
    id: 7.5,
    title: 'Let’s see more 👀',
    body: 'Opening the full story — who, when, how much, and how to pull up.',
    noSpotlight: true,
    nextStep: 7.8,
  },
  {
    id: 7.8,
    title: 'No gatekeeping 📖',
    body: 'Scroll through the details — everything you need is right here.',
    selector: '.sheet',
    noSpotlight: true,
    nextStep: 8,
    hand: 'scroll',
  },
  {
    id: 8,
    title: 'Looks great! Now tap Attend 🙌',
    body: 'Tap ATTEND at the bottom to see how to pull up.',
    selector: '.sheet__cta button',
    noSpotlight: true,
    nextStep: 8.5,
    hand: 'point',
    advanceOn: '.sheet__cta button',
  },
  {
    id: 8.5,
    title: 'Confirm the details 💬',
    body: 'You can check the info, tap Go to organizer’s WhatsApp, or go back. (Demo only — not real event info yet!)',
    noSpotlight: true,
    cta: 'Great!',
    nextStep: 9,
  },
  {
    id: 9,
    title: 'It’s that easy! 🎉',
    body: 'No more bored weekends stuck inside!',
    cta: 'I want in →',
    center: true,
  },
];

interface Box { top: number; left: number; width: number; height: number }
interface HandPos { x: number; y: number; press?: boolean }

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

function setNativeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export default function TourOverlay({ step, onStep, onFinish, onSkip }: TourProps) {
  const [rect, setRect] = useState<Box | null>(null);
  const [demoSel, setDemoSel] = useState<string | null>(null);
  const [pinSel, setPinSel] = useState<string | null>(null);
  const [demoHand, setDemoHand] = useState<HandPos | null>(null);
  const [panned, setPanned] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [settled, setSettled] = useState(true);

  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  const cfg = STEPS.find((s) => s.id === step);
  const active = step >= 0 && !!cfg;
  const selector = demoSel ?? pinSel ?? cfg?.selector ?? null;

  useEffect(() => {
    setDemoSel(null);
    setPinSel(null);
    setDemoHand(null);
    setPanned(false);
    setFallback(false);
    setSettled(step !== 4 && step !== 6.5);
    if (!active) return;
    const needsFallback = step === 4 || step === 6 || step === 6.5 || step === 7 || step === 7.8 || step === 8;
    if (!needsFallback) return;
    const t = window.setTimeout(() => setFallback(true), 8000);
    return () => window.clearTimeout(t);
  }, [step, active]);

  useEffect(() => {
    const b = document.body.classList;
    b.toggle('tour-ghost', step === 1);
    let t: number | undefined;
    if (step === 2) {
      b.add('tour-reveal');
      t = window.setTimeout(() => b.remove('tour-reveal'), 2400);
    } else {
      b.remove('tour-reveal');
    }
    return () => {
      if (t) window.clearTimeout(t);
      b.remove('tour-ghost', 'tour-reveal');
    };
  }, [step]);

  useEffect(() => {
    if (!active || !selector) {
      setRect(null);
      return;
    }
    let raf = 0;
    let last = '';
    const tick = () => {
      const el = document.querySelector(selector);
      const r = el ? el.getBoundingClientRect() : null;
      const key = r ? `${r.left | 0},${r.top | 0},${r.width | 0},${r.height | 0}` : '';
      if (key !== last) {
        last = key;
        setRect(r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [selector, active]);

  useEffect(() => {
    if (step !== 3) return;
    let dist = 0;
    let lastTouch: { x: number; y: number } | null = null;
    const bump = (n: number) => {
      dist += n;
      if (dist > 160) setPanned(true);
    };
    const inMap = (t: EventTarget | null) => t instanceof Element && !!t.closest('.map');
    const pm = (e: PointerEvent) => {
      if (e.buttons > 0 && inMap(e.target)) bump(Math.abs(e.movementX) + Math.abs(e.movementY) || 4);
    };
    const wh = (e: WheelEvent) => inMap(e.target) && bump(40);
    const tm = (e: TouchEvent) => {
      if (!inMap(e.target)) return;
      const t = e.touches[0];
      if (lastTouch) bump(Math.abs(t.clientX - lastTouch.x) + Math.abs(t.clientY - lastTouch.y));
      lastTouch = { x: t.clientX, y: t.clientY };
    };
    const te = () => (lastTouch = null);
    document.addEventListener('pointermove', pm, true);
    document.addEventListener('wheel', wh, { capture: true, passive: true });
    document.addEventListener('touchmove', tm, { capture: true, passive: true });
    document.addEventListener('touchend', te, true);
    return () => {
      document.removeEventListener('pointermove', pm, true);
      document.removeEventListener('wheel', wh, true);
      document.removeEventListener('touchmove', tm, true);
      document.removeEventListener('touchend', te, true);
    };
  }, [step]);

  /* step 6: slowly type "music" letter-by-letter, then highlight Search button */
  useEffect(() => {
    if (step !== 6) return;
    let dead = false;

    (async () => {
      const input = document.querySelector<HTMLInputElement>(SEARCH_INPUT);
      if (!input) return;
      setNativeValue(input, '');
      await wait(600);
      if (dead) return;

      setDemoSel(SEARCH_INPUT);
      await wait(500);
      if (dead) return;

      for (let i = 1; i <= SEARCH_TEXT.length; i++) {
        if (dead) return;
        setNativeValue(input, SEARCH_TEXT.slice(0, i));
        await wait(TYPE_DELAY);
      }
      await wait(400);
      if (dead) return;

      setDemoSel(SEARCH_BUTTON);
    })();

    return () => {
      dead = true;
    };
  }, [step]);

  /* step 4: fly the map to the pulsing Robot Battle pin (e21), then highlight once settled */
  useEffect(() => {
    if (step !== 4) return;
    const t1 = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('sq:tour-focus', { detail: { id: 'e21' } }));
    }, 200);
    const t2 = window.setTimeout(() => setSettled(true), 2500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.dispatchEvent(new CustomEvent('sq:tour-focus', { detail: { id: null } }));
    };
  }, [step]);

  /* step 6.5: pan to a matching music pin and spotlight it once settled */
  useEffect(() => {
    if (step !== 6.5) return;
    const onFocused = (e: Event) => {
      const id = (e as CustomEvent<{ id: string }>).detail?.id;
      if (id) setPinSel(`.pin-wrap[data-id="${CSS.escape(id)}"]`);
    };
    window.addEventListener('sq:tour-focused', onFocused);
    const t1 = window.setTimeout(() => window.dispatchEvent(new CustomEvent('sq:tour-focus')), 400);
    const t2 = window.setTimeout(() => setSettled(true), 2700);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('sq:tour-focused', onFocused);
      window.dispatchEvent(new CustomEvent('sq:tour-focus', { detail: { id: null } }));
    };
  }, [step]);

  /* step 7.5: tiny hand glides to the collapsed card and smoothly expands it */
  useEffect(() => {
    if (step !== 7.5) return;
    let dead = false;
    (async () => {
      await wait(650);
      if (dead) return;
      const target = document.querySelector<HTMLElement>('.peek') ?? document.querySelector<HTMLElement>('.sheet__grab button[aria-label="Expand details"]');
      if (!target) {
        onStepRef.current(7.8);
        return;
      }
      const r = target.getBoundingClientRect();
      setDemoHand({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 });
      await wait(950);
      if (dead) return;
      setDemoHand({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, press: true });
      await wait(300);
      target.click();
      await wait(550);
      if (dead) return;
      setDemoHand(null);
      await wait(700);
      if (!dead) onStepRef.current(7.8);
    })();
    return () => {
      dead = true;
    };
  }, [step]);

  /* step 7.8: advance when the user scrolls the expanded card near the bottom */
  useEffect(() => {
    if (step !== 7.8) return;
    const body = document.querySelector<HTMLElement>('.sheet__body');
    if (!body) return;
    const onScroll = () => {
      if (body.scrollTop + body.clientHeight >= body.scrollHeight - 40) {
        onStepRef.current(8);
      }
    };
    body.addEventListener('scroll', onScroll, { passive: true });
    return () => body.removeEventListener('scroll', onScroll);
  }, [step]);

  /* advanceOn click listener */
  useEffect(() => {
    if (!cfg?.advanceOn || cfg.nextStep == null) return;
    const next = cfg.nextStep;
    const sel = cfg.advanceOn;
    const delay = cfg.advanceDelay ?? 450;
    let t: number | undefined;
    const h = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest(sel)) {
        setSettled(false); // unhighlight immediately when the user cooperates
        window.clearTimeout(t);
        t = window.setTimeout(() => onStepRef.current(next), delay);
      }
    };
    document.addEventListener('click', h, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('click', h, true);
    };
  }, [cfg]);

  if (!active || !cfg) return null;

  const idx = STEPS.findIndex((s) => s.id === step);
  const isFullScreen = !!rect && rect.width >= window.innerWidth - 2 && rect.height >= window.innerHeight - 2;
  const place = cfg.center
    ? 'center'
    : step === 8.5 || (rect && !isFullScreen && rect.top + rect.height / 2 > window.innerHeight * 0.5)
      ? 'top'
      : 'bottom';

  let hand: (HandPos & { mode: 'demo' | 'point' | 'drag' | 'scroll' }) | null = null;
  if (demoHand) hand = { ...demoHand, mode: 'demo' };
  else if (cfg.hand === 'drag' && !panned) hand = { x: window.innerWidth / 2, y: window.innerHeight / 2, mode: 'drag' };
  else if (cfg.hand === 'scroll' && rect) {
    hand = { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.5, mode: 'scroll' };
  } else if (cfg.hand === 'point' && rect) {
    hand = { x: rect.left + rect.width / 2, y: rect.top + Math.min(rect.height * 0.55, 56), mode: 'point' };
  }

  const primary = cfg.id === 3 ? panned : true;

  return (
    <div className="tour" role="dialog" aria-modal="false" aria-label="Interactive product tour">
      {cfg.block && <div className="tour__blocker" />}

      {settled && rect && !cfg.noSpotlight ? (
        <div
          className={`tour__spotlight ${cfg.glowMap && isFullScreen ? 'tour__spotlight--map' : ''}`}
          style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }}
        />
      ) : step === 1 ? (
        <div className="tour__scrim" />
      ) : cfg.center ? (
        <div className="tour__scrim tour__scrim--strong" />
      ) : null}

      {settled && hand && (
        <div
          className={`tour__hand tour__hand--${hand.mode} ${hand.press ? 'tour__hand--press' : ''}`}
          style={{ left: hand.x, top: hand.y }}
          aria-hidden
        >
          <span className="tour__ripple" />
          <span className="tour__hand-i">👆</span>
        </div>
      )}

      <div className={`tour__card tour__card--${place}`} key={step}>
        <div className="tour__top">
          <span className="tour__badge">SIDE QUEST TOUR · {idx + 1}/{STEPS.length}</span>
          <button type="button" className="tour__skip" onClick={onSkip}>
            Skip
          </button>
        </div>
        <h3>{cfg.title}</h3>
        <p>{cfg.body}</p>
        {cfg.id === 3 && (
          <p className="tour__hint">
            {panned ? 'Nice moves! 🙌 Explore as long as you like, then hit Next.' : 'Try it: drag anywhere on the map.'}
          </p>
        )}
        <div className="tour__actions">
          {cfg.cta ? (
            <button
              type="button"
              className={`btn ${primary ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => (cfg.id === 9 ? onFinish() : onStep(cfg.nextStep!))}
            >
              {cfg.cta}
            </button>
          ) : fallback && cfg.nextStep != null ? (
            <button type="button" className="btn btn--ghost" onClick={() => onStep(cfg.nextStep!)}>
              Next →
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
