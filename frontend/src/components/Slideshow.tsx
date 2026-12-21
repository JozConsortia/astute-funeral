import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

export interface Slide {
  /** Short name, read out by screen readers and used on the dot buttons. */
  label: string;
  content: ReactNode;
}

/**
 * A cross-fading slideshow. It moves on by itself, and stops while the pointer is over it, while something in it has
 * focus, or when the pause button is pressed. With reduced motion turned on it starts paused.
 *
 * The progress bar in the active dot is a CSS animation, and the next slide comes up when it ends, so the bar and the
 * slide change can never drift apart. Pausing pauses the animation. (No inline styles: the site's CSP forbids them.)
 */
export function Slideshow({ slides, label, className = '' }: { slides: Slide[]; label: string; className?: string }) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const swipeStart = useRef<number | null>(null);

  const count = slides.length;
  const go = (i: number) => setIndex((i + count) % count);
  const paused = userPaused || hovering || focused;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') go(index - 1);
    else if (e.key === 'ArrowRight') go(index + 1);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') swipeStart.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? index + 1 : index - 1);
  };

  return (
    <section
      className={`slideshow${paused ? ' is-paused' : ''} ${className}`.trim()}
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipeStart.current = null)}
    >
      <div className="slideshow__track" aria-live={paused ? 'polite' : 'off'}>
        {slides.map((slide, i) => (
          <div
            key={slide.label}
            className={`slideshow__slide${i === index ? ' is-active' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${slide.label}`}
            aria-hidden={i !== index}
            inert={i !== index}
          >
            {slide.content}
          </div>
        ))}
      </div>

      <div className="slideshow__controls container">
        <button type="button" className="slideshow__btn" onClick={() => go(index - 1)} aria-label="Previous slide">
          <Chevron dir="left" />
        </button>
        <div className="slideshow__dots">
          {slides.map((slide, i) => (
            <button
              key={slide.label}
              type="button"
              className={`slideshow__dot${i === index ? ' is-active' : ''}`}
              onClick={() => go(i)}
              aria-label={`Show slide ${i + 1}: ${slide.label}`}
              aria-current={i === index ? 'true' : undefined}
            >
              <span className="slideshow__bar">
                {i === index && <span key={index} className="slideshow__fill" onAnimationEnd={() => go(index + 1)} />}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="slideshow__btn" onClick={() => go(index + 1)} aria-label="Next slide">
          <Chevron dir="right" />
        </button>
        <button
          type="button"
          className="slideshow__btn slideshow__btn--pause"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {userPaused ? <path d="M8 5v14l11-7Z" /> : <path d="M8 5h3v14H8zM13 5h3v14h-3z" />}
          </svg>
        </button>
        <span className="slideshow__count" aria-hidden="true">
          {String(index + 1).padStart(2, '0')} <span>/ {String(count).padStart(2, '0')}</span>
        </span>
      </div>
    </section>
  );
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={dir === 'left' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
    </svg>
  );
}
