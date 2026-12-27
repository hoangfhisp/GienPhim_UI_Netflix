import Artplayer from 'artplayer';
import Hls from 'hls.js';

const MAX_NETWORK_RETRIES = 3;
const MAX_MEDIA_RETRIES = 3;

const HLS_CONFIG = {
  enableWorker: true,
  lowLatencyMode: false,
  backBufferLength: 30,
  maxBufferLength: 30,
  maxMaxBufferLength: 60,
};

export function isIOSDevice() {
  if (Artplayer.utils?.isIOS13) return true;
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua) && !window.MSStream) return true;
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

export function canPlayNativeHls(videoEl) {
  if (!videoEl?.canPlayType) return false;
  return Boolean(
    videoEl.canPlayType('application/vnd.apple.mpegurl') ||
      videoEl.canPlayType('application/x-mpegurl')
  );
}

export function shouldPreferNativeHls() {
  return isIOSDevice();
}

export function destroyHlsInstance(player) {
  if (!player?.hls) return;
  try {
    player.hls.detachMedia();
    player.hls.destroy();
  } catch { /* ignore */ }
  player.hls = null;
}

export function attachHlsStream(videoEl, m3u8Url, player) {
  if (player.isDestroy) return;

  destroyHlsInstance(player);

  // Prefer Native HLS on iOS/iPadOS to bypass ManagedMediaSource seeking stalls
  if (isIOSDevice() && canPlayNativeHls(videoEl)) {
    videoEl.src = m3u8Url;
    return;
  }

  if (Hls.isSupported()) {
    const hls = new Hls(HLS_CONFIG);
    let networkRetries = 0;
    let mediaRetries = 0;

    hls.on(Hls.Events.FRAG_BUFFERED, () => {
      networkRetries = 0;
      mediaRetries = 0;
    });

    hls.on(Hls.Events.ERROR, (_, data) => {
      if (!data?.fatal || player.isDestroy || player.hls !== hls) return;

      if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < MAX_NETWORK_RETRIES) {
        networkRetries += 1;
        hls.startLoad();
        return;
      }

      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < MAX_MEDIA_RETRIES) {
        mediaRetries += 1;
        hls.recoverMediaError();
        return;
      }

      destroyHlsInstance(player);
    });

    hls.loadSource(m3u8Url);
    hls.attachMedia(videoEl);
    player.hls = hls;
    player.once('destroy', () => {
      if (player.hls === hls) {
        destroyHlsInstance(player);
      }
    });
    return;
  }

  if (canPlayNativeHls(videoEl)) {
    videoEl.src = m3u8Url;
  }
}

export function destroyArtInstance(art) {
  if (!art) return;
  try {
    const video = art.video;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  } catch { /* ignore */ }
  destroyHlsInstance(art);
  try {
    art.destroy(true);
  } catch { /* ignore */ }
}
