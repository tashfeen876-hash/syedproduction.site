'use client';

import { useEffect, useRef } from 'react';
import { largeImageUrl } from '@/lib/data';
import type { Destination } from '@/types';

const DURATION = 7000;

/** How many upcoming cards are shown in the rail at once. */
const RAIL_COUNT = 3;

/** Custom slide backgrounds, in slide order. Slides beyond the list fall back to service images. */
const SLIDE_IMAGES = [
  '/images/services/IMG_9471.PNG',
  '/images/services/spotlight/IMG_9459.jpg',
  '/images/services/spotlight/IMG_9468.jpg',
  '/images/services/spotlight/IMG_9469.jpg',
  '/images/services/spotlight/IMG_9480.jpg',
  '/images/services/spotlight/IMG_9481.jpg',
];

const GRADIENTS = [
  'linear-gradient(160deg,#161310 0%,#2b2417 45%,#0a0a0a 100%)',
  'linear-gradient(160deg,#12100d 0%,#241d12 50%,#080808 100%)',
  'linear-gradient(160deg,#1a1712 0%,#332a18 50%,#0a0a0a 100%)',
  'linear-gradient(160deg,#0f0f10 0%,#221e16 55%,#070707 100%)',
];

type Slide = {
  id: number;
  place: string;
  title: [string, string];
  desc: string;
  img: string;
  grad: string;
  hideText: boolean;
};

function capitalize(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function splitTitle(name: string): [string, string] {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [name, ''];
  const mid = Math.floor(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

function buildSlides(items: Destination[]): Slide[] {
  return items.map((dest, i) => ({
    id: dest.id,
    place: `${capitalize(dest.category)} · ${dest.tier}`,
    title: splitTitle(dest.name),
    desc: dest.description,
    img: SLIDE_IMAGES[i] ?? largeImageUrl(dest.image),
    grad: GRADIENTS[i % GRADIENTS.length] ?? GRADIENTS[0] ?? '#000000',
    hideText: i === 0,
  }));
}

export default function SpotlightSlider({
  items,
  onOpen,
}: {
  items: Destination[];
  onOpen: (id: number) => void;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const first = buildSlides(items)[0];

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const hero = rootEl;

    const need = (selector: string): HTMLElement => {
      const el = hero.querySelector(selector) as HTMLElement | null;
      if (!el) throw new Error(`SpotlightSlider: missing ${selector}`);
      return el;
    };

    const rail = need('.hs-rail');
    const wrap = need('.hs-railwrap');
    const bgA = need('.hs-bg .a');
    const bgB = need('.hs-bg .b');
    const lines = Array.from(
      hero.querySelectorAll<HTMLElement>('.hs-title .ln span')
    );
    const eyebrow = need('[data-k="eyebrow"] span');
    const desc = need('[data-k="desc"]');
    const topBar = need('.hs-top i');
    const lineBar = need('.hs-line i');
    const num = need('.hs-num span');
    const ring = need('.hs-ring');
    const cta = need('.hs-cta');
    const saveBtn = need('.hs-save');

    const slides = buildSlides(items);
    const N = slides.length;
    if (N === 0) return;
    const at = (index: number): Slide => slides[index] as Slide;

    const pad = (n: number) => String(n).padStart(2, '0');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const T = reduce ? 0.001 : 1;
    const D = reduce ? 1 : 900;
    const ease = 'cubic-bezier(.7,0,.2,1)';

    let cur = 0;
    let busy = false;
    let t0 = performance.now();
    let paused = false;
    let elapsed = 0;
    let raf = 0;
    const timers: number[] = [];

    const bgFor = (slide: Slide) =>
      `url("${slide.img}") center/cover no-repeat, ${slide.grad}`;

    const order = (n: number) =>
      Array.from(
        { length: Math.min(RAIL_COUNT, N - 1) },
        (_, j) => (n + 1 + j) % N
      );

    function makeCard(i: number) {
      const slide = at(i);
      const card = document.createElement('div');
      card.className = `hs-card${slide.hideText ? ' hs-card--plain' : ''}`;
      card.dataset.i = String(i);
      card.style.background = bgFor(slide);

      if (!slide.hideText) {
        const body = document.createElement('div');
        body.className = 't';
        const small = document.createElement('small');
        small.textContent = slide.place;
        const strong = document.createElement('strong');
        strong.textContent = slide.title.join(' ');
        body.append(small, strong);
        card.appendChild(body);
      }

      card.addEventListener('click', () => go(i));
      return card;
    }

    function renderRail(n: number) {
      rail.replaceChildren(...order(n).map(makeCard));
      rail.style.transform = '';
    }

    function setText(n: number) {
      const slide = at(n);
      hero.classList.toggle('hs-no-text', slide.hideText);
      eyebrow.textContent = slide.place.split(' · ')[0] ?? '';
      lines.forEach((line, i) => {
        line.textContent = slide.title[i] || '';
      });
      desc.textContent = slide.desc;
      num.textContent = pad(n + 1);
    }

    function textOut() {
      lines.forEach((line, i) =>
        line.animate(
          [{ transform: 'none' }, { transform: 'translateY(-110%)' }],
          { duration: 420 * T, delay: i * 60, easing: ease, fill: 'forwards' }
        )
      );
      hero
        .querySelectorAll('.hs-in')
        .forEach((el) =>
          el.animate(
            [
              { opacity: 1, transform: 'none' },
              { opacity: 0, transform: 'translateY(-10px)' },
            ],
            { duration: 300 * T, easing: 'ease-in', fill: 'forwards' }
          )
        );
      num.animate(
        [{ transform: 'none' }, { transform: 'translateY(-100%)' }],
        { duration: 300 * T, easing: ease, fill: 'forwards' }
      );
    }

    function textIn() {
      lines.forEach((line, i) => {
        line.getAnimations().forEach((a) => a.cancel());
        line.animate(
          [{ transform: 'translateY(110%)' }, { transform: 'none' }],
          {
            duration: 800 * T,
            delay: 80 + i * 90,
            easing: 'cubic-bezier(.2,.8,.2,1)',
            fill: 'both',
          }
        );
      });
      hero.querySelectorAll('.hs-in').forEach((el, i) => {
        el.getAnimations().forEach((a) => a.cancel());
        el.animate(
          [
            { opacity: 0, transform: 'translateY(16px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 700 * T,
            delay: 260 + i * 90,
            easing: 'cubic-bezier(.2,.8,.2,1)',
            fill: 'both',
          }
        );
      });
      num.getAnimations().forEach((a) => a.cancel());
      num.animate(
        [{ transform: 'translateY(100%)' }, { transform: 'none' }],
        { duration: 500 * T, delay: 120, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
      );
    }

    function finish(n: number) {
      cur = n;
      renderRail(n);
      busy = false;
      elapsed = 0;
      t0 = performance.now();
      paused = false;
    }

    function go(target: number, dir = 1) {
      if (busy || target === cur) return;
      busy = true;
      paused = true;

      const children = rail.children;
      const step =
        children.length > 1
          ? (children[1] as HTMLElement).offsetLeft -
            (children[0] as HTMLElement).offsetLeft
          : 0;
      const heroRect = hero.getBoundingClientRect();
      textOut();

      if (dir === 1) {
        const seq = order(cur);
        const k = seq.indexOf(target);
        const cards = Array.from(rail.children) as HTMLElement[];
        const card = cards[k];
        const expand = document.createElement('div');
        expand.className = 'hs-exp';
        expand.style.background = bgFor(at(target));

        if (card) {
          const rect = card.getBoundingClientRect();
          Object.assign(expand.style, {
            left: `${rect.left - heroRect.left}px`,
            top: `${rect.top - heroRect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            borderRadius: getComputedStyle(card).borderRadius,
          });
          card.style.visibility = 'hidden';
        }

        hero.appendChild(expand);
        expand.animate(
          [
            {
              left: expand.style.left,
              top: expand.style.top,
              width: expand.style.width,
              height: expand.style.height,
              transform: 'scale(1)',
              offset: 0,
            },
            { transform: 'scale(1.06)', offset: 0.12 },
            {
              left: '0px',
              top: '0px',
              width: `${heroRect.width}px`,
              height: `${heroRect.height}px`,
              borderRadius: '0px',
              transform: 'scale(1)',
              offset: 1,
            },
          ],
          { duration: D, easing: ease, fill: 'forwards' }
        );

        const shift = -(k + 1) * step;
        cards.forEach((c, i) => {
          if (i === k) return;
          c.style.transition = `transform ${D * 0.95}ms ${ease}, opacity .5s`;
          c.style.transform = `translateX(${shift}px)`;
          if (i < k) c.style.opacity = '0';
        });

        // The cards that slide in from the right to refill the 3-card window.
        const last = seq[seq.length - 1] ?? cur;
        const incoming = Array.from(
          { length: k + 1 },
          (_, j) => (last + 1 + j) % N
        );
        incoming.forEach((i, j) => {
          const c = makeCard(i);
          c.style.opacity = '0';
          rail.appendChild(c);
          void c.offsetWidth;
          c.style.transition = `transform ${D * 0.95}ms ${ease}`;
          c.style.transform = `translateX(${shift}px)`;
          c.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 600,
            delay: 300 + j * 80,
            fill: 'forwards',
          });
        });

        timers.push(
          window.setTimeout(() => {
            setText(target);
            textIn();
          }, 480 * T)
        );
        timers.push(
          window.setTimeout(() => {
            bgA.style.background = bgFor(at(target));
            expand.remove();
            finish(target);
          }, D + 40)
        );
      } else {
        bgB.style.background = bgFor(at(target));
        bgB.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: D,
          easing: ease,
          fill: 'forwards',
        });

        const newCard = makeCard(cur);
        rail.prepend(newCard);
        const last = rail.lastElementChild as HTMLElement | null;
        if (last) {
          last.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 400,
            fill: 'forwards',
          });
        }
        rail.animate(
          [{ transform: `translateX(${-step}px)` }, { transform: 'none' }],
          { duration: D, easing: ease }
        );
        newCard.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: D,
          easing: ease,
        });

        timers.push(
          window.setTimeout(() => {
            setText(target);
            textIn();
          }, 480 * T)
        );
        timers.push(
          window.setTimeout(() => {
            bgA.style.background = bgFor(at(target));
            bgB.getAnimations().forEach((a) => a.cancel());
            finish(target);
          }, D + 40)
        );
      }
    }

    function tick(now: number) {
      if (!paused && !document.hidden) {
        elapsed += now - t0;
        const progress = Math.min(elapsed / DURATION, 1);
        topBar.style.width = lineBar.style.width = `${progress * 100}%`;
        if (progress >= 1) go((cur + 1) % N);
      } else if (busy) {
        topBar.style.width = lineBar.style.width = '0%';
      }
      t0 = now;
      raf = requestAnimationFrame(tick);
    }

    const arrowButtons = Array.from(
      hero.querySelectorAll<HTMLElement>('.hs-arrow')
    );
    const onArrow = (event: Event) => {
      const dir = Number((event.currentTarget as HTMLElement).dataset.dir);
      go(dir === 1 ? (cur + 1) % N : (cur - 1 + N) % N, dir);
    };
    arrowButtons.forEach((button) => button.addEventListener('click', onArrow));

    let startX: number | null = null;
    const onTouchStart = (event: TouchEvent) => {
      startX = event.touches[0]?.clientX ?? null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (startX == null) return;
      const dx = (event.changedTouches[0]?.clientX ?? startX) - startX;
      startX = null;
      if (Math.abs(dx) > 50) {
        if (dx < 0) go((cur + 1) % N, 1);
        else go((cur - 1 + N) % N, -1);
      }
    };
    hero.addEventListener('touchstart', onTouchStart, { passive: true });
    hero.addEventListener('touchend', onTouchEnd);

    const onMove = (event: MouseEvent) => {
      ring.style.left = `${event.clientX}px`;
      ring.style.top = `${event.clientY}px`;
      ring.classList.add('on');
    };
    const onLeave = () => ring.classList.remove('on');
    wrap.addEventListener('mousemove', onMove);
    wrap.addEventListener('mouseleave', onLeave);

    const onCta = () => onOpen(at(cur).id);
    cta.addEventListener('click', onCta);

    const onSave = () => {
      const active = saveBtn.classList.toggle('is-active');
      saveBtn.setAttribute('aria-pressed', String(active));
    };
    saveBtn.addEventListener('click', onSave);

    const onResize = () => {
      renderRail(cur);
      bgA.style.background = bgFor(at(cur));
    };
    window.addEventListener('resize', onResize);

    // Hide the fixed site navbar while this immersive section is on screen.
    const navObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        document.body.classList.toggle(
          'spotlight-active',
          Boolean(entry?.isIntersecting)
        );
      },
      { threshold: 0 }
    );
    navObserver.observe(hero);

    bgA.style.background = bgFor(at(0));
    setText(0);
    renderRail(0);
    textIn();
    if (!reduce) raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      arrowButtons.forEach((button) =>
        button.removeEventListener('click', onArrow)
      );
      hero.removeEventListener('touchstart', onTouchStart);
      hero.removeEventListener('touchend', onTouchEnd);
      wrap.removeEventListener('mousemove', onMove);
      wrap.removeEventListener('mouseleave', onLeave);
      cta.removeEventListener('click', onCta);
      saveBtn.removeEventListener('click', onSave);
      window.removeEventListener('resize', onResize);
      navObserver.disconnect();
      document.body.classList.remove('spotlight-active');
      hero.querySelectorAll('.hs-exp').forEach((node) => node.remove());
    };
  }, [items, onOpen]);

  if (!first) return null;

  return (
    <>
      <h2 className="hs-heading" id="hs-heading">The Collection</h2>
      <section
        className={`hs${first.hideText ? ' hs-no-text' : ''}`}
        id="featured-services"
        ref={rootRef}
        aria-roledescription="carousel"
        aria-labelledby="hs-heading"
      >
        <div className="hs-bg">
        <i className="a" />
        <i className="b" />
      </div>
      <div className="hs-shade" />
      <div className="hs-top">
        <i />
      </div>

      <div className="hs-content">
        <div className="hs-eyebrow hs-in" data-k="eyebrow">
          <b />
          <span>{first.place.split(' · ')[0]}</span>
        </div>
        <h2 className="hs-title">
          <span className="ln">
            <span>{first.title[0]}</span>
          </span>
          <span className="ln">
            <span>{first.title[1]}</span>
          </span>
        </h2>
        <p className="hs-desc hs-in" data-k="desc">
          {first.desc}
        </p>
        <div className="hs-actions hs-in" data-k="actions">
          <button className="hs-save" type="button" aria-label="Save service" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z" />
            </svg>
          </button>
          <button className="hs-cta" type="button">
            Explore service
          </button>
        </div>
      </div>

      <div className="hs-railwrap">
        <div className="hs-rail" />
      </div>

      <div className="hs-ctrl">
        <button className="hs-arrow" type="button" data-dir="-1" aria-label="Previous service">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button className="hs-arrow" type="button" data-dir="1" aria-label="Next service">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <div className="hs-line">
          <i />
        </div>
        <div className="hs-num">
          <span>01</span>
        </div>
      </div>
      <div className="hs-ring" />
    </section>
    </>
  );
}
