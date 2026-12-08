'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Script from 'next/script';

const ELFSIGHT_APP_CLASS = 'elfsight-app-4a08ff9c-7a93-4fa1-b0d3-efd480c7cc33';

type GoogleReviewsProps = {
  /** Rendered if the live widget fails to mount (e.g. plan/view limit). */
  fallback?: ReactNode;
};

/**
 * Live Google Reviews widget from Elfsight.
 *
 * `platform.js` scans the page for `.elfsight-app-*` containers and renders
 * the reviews into them. The container is present in the initial HTML, so the
 * script can pick it up as soon as it runs. If the widget never mounts
 * (account limit, blocked script), the fallback reviews are shown instead.
 */
export default function GoogleReviews({ fallback }: GoogleReviewsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const started = Date.now();

    const isRendered = () => {
      const el = containerRef.current;
      if (!el) return false;
      return el.childElementCount > 0 && el.getBoundingClientRect().height > 40;
    };

    const poll = () => {
      if (cancelled) return;
      if (isRendered()) {
        setShowFallback(false);
        return;
      }
      if (Date.now() - started > 9000) {
        setShowFallback(true);
      }
      if (Date.now() - started < 30000) {
        window.setTimeout(poll, 500);
      }
    };

    const timer = window.setTimeout(poll, 500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <Script src="https://elfsightcdn.com/platform.js" strategy="afterInteractive" />
      <div ref={containerRef} className={ELFSIGHT_APP_CLASS} />
      {showFallback && fallback}
    </>
  );
}
