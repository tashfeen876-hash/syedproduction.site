'use client';

import { useEffect, useRef, useState } from 'react';
import { assetUrl, videos } from '@/lib/data';
import { getVideoEmbed, posterForVideo } from '@/utils/video';
import SectionHeader from '@/components/SectionHeader';
import ReelsViewer from './ReelsViewer';

export function VideoGrid({ reveal = false }: { reveal?: boolean }) {
  const [reelsIndex, setReelsIndex] = useState<number | null>(null);

  return (
    <>
      <div className={`video-grid${reveal ? ' reveal-up' : ''}`} id="videoGrid">
        {videos.map((v, index) => {
          const embed = getVideoEmbed(v.videoUrl);
          const src = assetUrl(v.videoUrl);

          return (
            <button
              type="button"
              key={`${v.videoUrl}-${index}`}
              className="video-card"
              data-video={src}
              data-video-type={embed.type}
              aria-label={`Open production ${index + 1} in the video viewer`}
              onClick={() => setReelsIndex(index)}
            >
              {embed.type === 'youtube' && embed.videoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${embed.videoId}?mute=1&controls=0&showinfo=0&modestbranding=1&rel=0`}
                  title={`Production ${index + 1}`}
                  allow="encrypted-media; picture-in-picture"
                  loading="lazy"
                />
              ) : embed.type === 'instagram' || embed.type === 'facebook' ? (
                <iframe
                  src={embed.embedUrl}
                  title={`Production ${index + 1}`}
                  allow="encrypted-media"
                  loading="lazy"
                />
              ) : (
                <VideoPreview
                  src={src}
                  poster={assetUrl(posterForVideo(v.videoUrl))}
                />
              )}
              <span className="video-card-scrim" aria-hidden="true" />
              <span className="video-card-play" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22">
                  <path d="M8 5.6v12.8L19 12z" fill="currentColor" />
                </svg>
              </span>
              <span className="video-card-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
            </button>
          );
        })}
      </div>

      <ReelsViewer
        items={videos}
        startIndex={reelsIndex}
        onClose={() => setReelsIndex(null)}
      />
    </>
  );
}

export default function VideoShowcase() {
  return (
    <section className="video-showcase section" id="videos">
      <div className="container">
        <SectionHeader section="videos" />
        <VideoGrid reveal />
      </div>
    </section>
  );
}

let activePreview: HTMLVideoElement | null = null;

function VideoPreview({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const play = () => {
      if (reducedMotion) return;
      if (activePreview && activePreview !== el) activePreview.pause();
      activePreview = el;
      el.play().catch(() => {});
    };
    const pause = () => {
      el.pause();
      if (activePreview === el) activePreview = null;
    };

    if (!('IntersectionObserver' in window)) {
      play();
      return () => pause();
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) play();
          else pause();
        }
      },
      { threshold: 0.45 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      pause();
    };
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={poster || undefined}
      disablePictureInPicture
      src={src}
      aria-hidden="true"
    />
  );
}
