import { useEffect, useRef } from 'react';
import Artplayer from 'artplayer';
import {
  attachHlsStream,
  destroyArtInstance,
  shouldPreferNativeHls,
} from './hlsAdapter';
import { setupMobileTouchSeek } from './mobileTouchSeek';
import {
  PROGRESS_SAVE_INTERVAL_MS,
  getSavedProgress,
  removeProgress,
  saveProgress,
} from './playbackProgress';

export default function ArtplayerPlayer({ url, movieSlug, epSlug, onReady, className, style }) {
  const artContainerRef = useRef(null);
  const artRef = useRef(null);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (!url || !artContainerRef.current) return;

    if (artRef.current) {
      destroyArtInstance(artRef.current);
      artRef.current = null;
    }

    const preferNativeHls = shouldPreferNativeHls();
    const isMobile = Boolean(Artplayer.utils?.isMobile);

    const art = new Artplayer({
      container: artContainerRef.current,
      url,
      autoplay: true,
      muted: false,
      volume: 0.7,
      theme: '#e50914',
      playbackRate: true,
      aspectRatio: true,
      setting: true,
      fullscreen: true,
      pip: true,
      miniProgressBar: true,
      playsInline: true,
      autoPlayback: false,
      airplay: true,
      hotkey: true,
      gesture: !isMobile,
      moreVideoAttr: {
        playsInline: true,
        'webkit-playsinline': true,
        ...(preferNativeHls ? {} : { crossOrigin: 'anonymous' }),
      },
      lock: true,
      customType: {
        m3u8: attachHlsStream,
      },
    });

    artRef.current = art;
    const touchSeek = setupMobileTouchSeek(art);

    // Ensure loading spinner clears on playback resume or completed seek
    art.on('video:playing', () => {
      art.loading.show = false;
    });
    art.on('video:seeked', () => {
      art.loading.show = false;
    });

    // One-shot Auto Resume supporting both iOS Native HLS (loadedmetadata) and hls.js (ready)
    let hasRestoredProgress = false;
    const restoreSavedProgress = () => {
      if (hasRestoredProgress || art.isDestroy) return;
      const duration = art.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      hasRestoredProgress = true;
      const time = getSavedProgress(movieSlug, epSlug, url);
      if (time > 5 && time < duration - 10) {
        art.currentTime = time;
      }
    };
    art.once('video:loadedmetadata', restoreSavedProgress);
    art.once('ready', restoreSavedProgress);

    // Throttled playback progress persistence, skipping active scrubbing/seeking
    let lastSavedAt = 0;
    const persistProgress = (force = false) => {
      if (art.isDestroy || touchSeek.isScrubbing() || art.video?.seeking) return;
      const duration = art.duration;
      const currentTime = art.currentTime;
      if (!Number.isFinite(duration) || currentTime <= 5 || currentTime >= duration - 10) {
        return;
      }
      const now = Date.now();
      if (!force && now - lastSavedAt < PROGRESS_SAVE_INTERVAL_MS) return;
      lastSavedAt = now;
      saveProgress(movieSlug, epSlug, url, currentTime);
    };

    art.on('video:timeupdate', () => persistProgress(false));
    art.on('video:pause', () => persistProgress(true));
    art.on('video:seeked', () => persistProgress(true));
    art.on('video:ended', () => {
      removeProgress(movieSlug, epSlug, url);
    });

    onReadyRef.current?.(art);

    return () => {
      touchSeek.destroy();
      destroyArtInstance(artRef.current);
      artRef.current = null;
    };
  }, [url, movieSlug, epSlug]);

  // Global keyboard shortcut: F key to toggle Fullscreen
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.isContentEditable
      ) {
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (artRef.current) {
          artRef.current.fullscreen = !artRef.current.fullscreen;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div
      ref={artContainerRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        inset: 0,
        pointerEvents: 'auto',
        ...style,
      }}
    />
  );
}
