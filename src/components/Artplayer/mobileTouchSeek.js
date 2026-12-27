import Artplayer from 'artplayer';

const SWIPE_ACTIVATION_PX = 12;
const SWIPE_AXIS_RATIO = 1.2;

function fallbackClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function fallbackSecondToTime(second) {
  const safe = Math.max(0, Math.floor(Number(second) || 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * Replaces Artplayer's continuous touchmove seeking on mobile with
 * commit-on-touchend scrubbing so rapid seeks don't thrash HLS buffering.
 */
export function setupMobileTouchSeek(art) {
  const noop = { isScrubbing: () => false, destroy: () => {} };
  if (!art || !Artplayer.utils?.isMobile) return noop;

  const { $bottom, $progress, $video } = art.template || {};
  if (!$bottom || !$progress || !$video) return noop;

  const clamp = Artplayer.utils?.clamp || fallbackClamp;
  const formatTime = Artplayer.utils?.secondToTime || fallbackSecondToTime;
  const moveRatio = Artplayer.TOUCH_MOVE_RATIO ?? 0.5;

  let mode = null; // null | 'progress' | 'video-pending' | 'video-scrub'
  let activeTouchId = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let pendingTime = null;
  let pendingPercent = null;
  let destroyed = false;

  const isScrubbing = () => mode === 'progress' || mode === 'video-scrub';

  const hasValidDuration = () => Number.isFinite(art.duration) && art.duration > 0;

  const findTouch = (touchList, id) => {
    if (!touchList || touchList.length === 0) return null;
    if (id === null || id === undefined) return touchList[0];
    for (let i = 0; i < touchList.length; i += 1) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  };

  const resetState = () => {
    mode = null;
    activeTouchId = null;
    startX = 0;
    startY = 0;
    startTime = 0;
    pendingTime = null;
    pendingPercent = null;
  };

  const restoreBarPosition = () => {
    if (hasValidDuration()) {
      const current = Number.isFinite(art.currentTime) ? art.currentTime : 0;
      art.emit('setBar', 'played', clamp(current / art.duration, 0, 1));
    }
    if (art.notice) {
      art.notice.show = '';
    }
  };

  const getProgressFromTouch = (touch) => {
    const rect = $progress.getBoundingClientRect();
    let percentage = 0;
    if (art.isRotate) {
      const span = rect.height || art.height || 1;
      percentage = clamp((touch.clientY - rect.top) / span, 0, 1);
    } else {
      const span = rect.width || art.width || 1;
      percentage = clamp((touch.clientX - rect.left) / span, 0, 1);
    }
    return {
      percentage,
      second: percentage * art.duration,
    };
  };

  const showScrubPreview = (event) => {
    if (pendingPercent === null || pendingTime === null) return;
    art.emit('setBar', 'played', pendingPercent, event);
    art.notice.show = `${formatTime(pendingTime)} / ${formatTime(art.duration)}`;
  };

  // Capture phase on $bottom intercepts $progress before Artplayer's bubble listener
  // while leaving .art-controls buttons untouched.
  const onBottomTouchStart = (e) => {
    if (!$progress.contains(e.target)) return;
    e.stopPropagation();

    if (e.touches.length !== 1 || art.isLock || !hasValidDuration()) return;
    e.preventDefault();

    const touch = e.touches[0];
    const { percentage, second } = getProgressFromTouch(touch);
    mode = 'progress';
    activeTouchId = touch.identifier ?? null;
    pendingPercent = percentage;
    pendingTime = second;
    showScrubPreview(e);
  };

  const onBottomTouchMove = (e) => {
    if ($progress.contains(e.target)) {
      e.stopPropagation();
    }

    if (mode !== 'progress' || e.touches.length !== 1 || art.isLock || !hasValidDuration()) return;
    const touch = findTouch(e.touches, activeTouchId);
    if (!touch) return;
    e.preventDefault();

    const { percentage, second } = getProgressFromTouch(touch);
    pendingPercent = percentage;
    pendingTime = second;
    showScrubPreview(e);
  };

  // Do NOT preventDefault on video touchstart so tap/double-tap still work.
  const onVideoTouchStart = (e) => {
    if (e.touches.length !== 1 || art.isLock || !hasValidDuration()) return;
    const touch = e.touches[0];
    activeTouchId = touch.identifier ?? null;
    startX = touch.pageX;
    startY = touch.pageY;
    startTime = Number.isFinite(art.currentTime) ? art.currentTime : 0;
    mode = 'video-pending';
    pendingTime = null;
    pendingPercent = null;
  };

  const onVideoTouchMove = (e) => {
    if (
      (mode !== 'video-pending' && mode !== 'video-scrub') ||
      e.touches.length !== 1 ||
      art.isLock ||
      !hasValidDuration()
    ) {
      return;
    }

    const touch = findTouch(e.touches, activeTouchId);
    if (!touch) return;

    const dx = touch.pageX - startX;
    const dy = touch.pageY - startY;

    if (mode === 'video-pending') {
      if (Math.hypot(dx, dy) < SWIPE_ACTIVATION_PX) return;
      const isSeekAxis = art.isRotate
        ? Math.abs(dy) > Math.abs(dx) * SWIPE_AXIS_RATIO
        : Math.abs(dx) > Math.abs(dy) * SWIPE_AXIS_RATIO;
      if (!isSeekAxis) {
        resetState();
        return;
      }
      mode = 'video-scrub';
    }

    e.preventDefault();
    const axisSpan = art.isRotate ? art.height || 1 : art.width || 1;
    const axisDelta = clamp((art.isRotate ? dy : dx) / axisSpan, -1, 1);
    const targetTime = clamp(startTime + art.duration * axisDelta * moveRatio, 0, art.duration);
    pendingTime = targetTime;
    pendingPercent = clamp(targetTime / art.duration, 0, 1);
    showScrubPreview(e);
  };

  const onTimeUpdate = () => {
    if (isScrubbing() && pendingPercent !== null) {
      art.emit('setBar', 'played', pendingPercent);
    }
  };

  const onDocumentTouchFinish = (e) => {
    if (activeTouchId !== null && e.changedTouches && !findTouch(e.changedTouches, activeTouchId)) {
      return;
    }

    if (mode === 'progress' || mode === 'video-scrub') {
      const commitTime = pendingTime;
      const commitPercent = pendingPercent;
      resetState();

      if (e.type === 'touchend' && Number.isFinite(commitTime) && hasValidDuration()) {
        art.emit('setBar', 'played', commitPercent);
        art.seek = commitTime;
      } else {
        restoreBarPosition();
      }
      return;
    }
    resetState();
  };

  $bottom.addEventListener('touchstart', onBottomTouchStart, { capture: true, passive: false });
  $bottom.addEventListener('touchmove', onBottomTouchMove, { capture: true, passive: false });
  $video.addEventListener('touchstart', onVideoTouchStart, { passive: true });
  $video.addEventListener('touchmove', onVideoTouchMove, { passive: false });
  document.addEventListener('touchend', onDocumentTouchFinish);
  document.addEventListener('touchcancel', onDocumentTouchFinish);
  art.on('video:timeupdate', onTimeUpdate);

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    resetState();
    $bottom.removeEventListener('touchstart', onBottomTouchStart, { capture: true });
    $bottom.removeEventListener('touchmove', onBottomTouchMove, { capture: true });
    $video.removeEventListener('touchstart', onVideoTouchStart);
    $video.removeEventListener('touchmove', onVideoTouchMove);
    document.removeEventListener('touchend', onDocumentTouchFinish);
    document.removeEventListener('touchcancel', onDocumentTouchFinish);
    art.off('video:timeupdate', onTimeUpdate);
  };

  art.once('destroy', destroy);

  return { isScrubbing, destroy };
}
