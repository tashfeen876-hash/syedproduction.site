'use client';

import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { assetUrl, videos } from '@/lib/data';
import { getVideoEmbed, posterForVideo } from '@/utils/video';
import { useScrollLock } from '@/hooks/useScrollLock';
import type { Video } from '@/types';

export default function ReelsViewer({
  items,
  startIndex,
  onClose,
}: {
  items: Video[];
  startIndex: number | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(startIndex ?? 0);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchX = useRef<number | null>(null);
  const { lock, unlock } = useScrollLock();
  const isOpen = startIndex !== null;

  useEffect(() => {
    if (startIndex !== null) setIndex(startIndex);
  }, [startIndex]);

  useEffect(() => {
    if (!isOpen) return;
    lock();
    return () => unlock();
  }, [isOpen, lock, unlock]);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    setPlaying(false);
    videoRef.current?.pause();
    const timer = setTimeout(() => setMounted(false), 300);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % items.length) + items.length) % items.length);
    },
    [items.length]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goTo(index + 1);
      if (e.key === 'ArrowLeft') goTo(index - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, index, goTo, onClose]);

  useEffect(() => {
    if (!mounted || !isOpen) return;
    setLoading(true);
    setFailed(false);
    const video = videoRef.current;
    if (!video) {
      setLoading(false);
      return;
    }
    video.muted = muted;
    video
      .play()
      .then(() => {
        setPlaying(true);
        setLoading(false);
      })
      .catch(() => {
        video.muted = true;
        setMuted(true);
        video
          .play()
          .then(() => {
            setPlaying(true);
            setLoading(false);
          })
          .catch(() => {
            setPlaying(false);
            setLoading(false);
          });
      });
  }, [mounted, isOpen, index]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (!isOpen || !playing) return;
    const onVisibility = () => {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) video.pause();
      else video.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isOpen, playing]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || failed) return;
    if (!video.paused) {
      video.pause();
      setPlaying(false);
      return;
    }
    video
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        video.muted = true;
        setMuted(true);
        video
          .play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false));
      });
  }, [failed]);

  const toggleFullscreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else stage.requestFullscreen?.().catch(() => {});
  }, []);

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
    if (Math.abs(delta) > 60) goTo(index + (delta < 0 ? 1 : -1));
    touchX.current = null;
  };

  if (!mounted) return null;

  const current = items[index] ?? items[0];
  if (!current) return null;
  const embed = getVideoEmbed(current.videoUrl);
  const poster = assetUrl(posterForVideo(current.videoUrl));

  return (
    <div
      className={`reels-viewer${visible ? ' open' : ''}`}
      id="reelsViewer"
      role="dialog"
      aria-modal="true"
      aria-label="Syed Production video viewer"
    >
      <div className="reels-topbar">
        <span className="reels-counter">
          {String(index + 1).padStart(2, '0')} <span>/</span>{' '}
          {String(items.length).padStart(2, '0')}
        </span>
        <span className="reels-brand">Syed Production</span>
        <div className="reels-actions">
          <button
            type="button"
            className={`reels-icon-btn${muted ? ' muted' : ''}`}
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
          >
            <svg className="icon-unmuted" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />
            </svg>
            <svg className="icon-muted" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M16 9l5 6M21 9l-5 6" />
            </svg>
          </button>
          <button
            type="button"
            className="reels-icon-btn"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
            </svg>
          </button>
          <button
            type="button"
            className="reels-icon-btn reels-close"
            onClick={onClose}
            aria-label="Close video viewer"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div className="reels-body">
        <button
          type="button"
          className="reels-nav reels-nav--prev"
          onClick={() => goTo(index - 1)}
          aria-label="Previous video"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        <div
          className="reels-stage"
          ref={stageRef}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {embed.type === 'direct' ? (
            <>
              <video
                key={current.videoUrl}
                ref={videoRef}
                src={assetUrl(current.videoUrl)}
                poster={poster || undefined}
                playsInline
                loop
                muted={muted}
                preload="metadata"
                disablePictureInPicture
                onClick={togglePlay}
                onCanPlay={() => setLoading(false)}
                onWaiting={() => setLoading(true)}
                onPlaying={() => {
                  setPlaying(true);
                  setLoading(false);
                }}
                onPause={() => setPlaying(false)}
                onError={() => {
                  setFailed(true);
                  setLoading(false);
                }}
              />
              {loading && !failed && <span className="reels-loading" aria-hidden="true" />}
              {!loading && !failed && !playing && (
                <button
                  type="button"
                  className="reels-center-play"
                  onClick={togglePlay}
                  aria-label="Play video"
                >
                  <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                    <path d="M8 5.6v12.8L19 12z" fill="currentColor" />
                  </svg>
                </button>
              )}
              {failed && (
                <p className="reels-error" role="status">
                  This video could not be loaded.
                </p>
              )}
            </>
          ) : (
            <iframe
              src={embed.embedUrl}
              title={`Production ${index + 1}`}
              allow="autoplay; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          )}
        </div>

        <button
          type="button"
          className="reels-nav reels-nav--next"
          onClick={() => goTo(index + 1)}
          aria-label="Next video"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <div className="reels-rail" role="tablist" aria-label="Choose a production">
          {items.map((item, i) => {
            const itemEmbed = getVideoEmbed(item.videoUrl);
            const thumb = itemEmbed.type === 'direct' ? assetUrl(posterForVideo(item.videoUrl)) : '';
            return (
              <button
                type="button"
                key={`${item.videoUrl}-${i}`}
                className={`reels-thumb${i === index ? ' active' : ''}`}
                onClick={() => goTo(i)}
                role="tab"
                aria-selected={i === index}
                aria-label={`Show production ${i + 1}`}
              >
                {thumb ? (
                  <img src={thumb} alt="" loading="lazy" />
                ) : (
                  <span aria-hidden="true">▶</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
