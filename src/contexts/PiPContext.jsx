/**
 * PiPContext – Quản lý Persistent iframe player toàn cục
 *
 * Logic hiển thị (trong PersistentPlayer):
 *   effectiveIsPiP = isPiP && !playerSlot
 *   - playerSlot != null (WatchPage mounted) → LUÔN watch mode, không float
 *   - playerSlot == null && isPiP       → PiP mode (floating)
 *   - playerSlot == null && !isPiP      → offscreen / hidden
 *
 * Tránh stale closure: startPiP dùng ref để đọc hasStarted mới nhất.
 */
import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

const PiPContext = createContext(null);

export function PiPProvider({ children }) {
  const [video, setVideoState] = useState({
    embedUrl: '', m3u8Url: '', movieName: '', movieSlug: '', epName: '', epSlug: '', serverIdx: 0, source: '',
  });
  const [isPiP, setIsPiP] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [playerSlot, setPlayerSlot] = useState(null);

  /* ── Refs để tránh stale closure trong cleanup ── */
  const hasStartedRef = useRef(false);
  const videoRef = useRef({ embedUrl: '', m3u8Url: '' });

  useEffect(() => { hasStartedRef.current = hasStarted; }, [hasStarted]);
  useEffect(() => { videoRef.current = video; }, [video]);

  /* ── Slot registration ── */
  const registerSlot = useCallback((el) => {
    setPlayerSlot(el instanceof Element ? el : null);
  }, []);

  const prevEmbedUrlRef = useRef('');

  /* ── Video registration ── */
  const registerVideo = useCallback((embedUrl, m3u8Url, movieName, movieSlug, epName = '', epSlug = '', serverIdx = 0, source = '') => {
    // Reset banner Play mỗi khi đổi phim hoặc đổi tập (embedUrl hoặc m3u8Url thay đổi)
    const currentUrl = embedUrl || m3u8Url;
    if (prevEmbedUrlRef.current && prevEmbedUrlRef.current !== currentUrl) {
      setHasStarted(false);
    }
    prevEmbedUrlRef.current = currentUrl;

    setVideoState({ embedUrl, m3u8Url, movieName, movieSlug, epName, epSlug, serverIdx, source });
  }, []);

  /** WatchPage overlay click → bắt đầu phát */
  const startVideo = useCallback(() => setHasStarted(true), []);

  /**
   * WatchPage cleanup → bật PiP.
   * Dùng ref để đọc giá trị MỚI NHẤT, tránh stale closure.
   */
  const startPiP = useCallback(() => {
    if (hasStartedRef.current && (videoRef.current.embedUrl || videoRef.current.m3u8Url)) {
      setIsPiP(true);
    }
  }, []); // deps rỗng = hàm stable, không bao giờ stale

  /** Đóng PiP hoàn toàn */
  const stopPiP = useCallback(() => {
    setIsPiP(false);
    setHasStarted(false);
    setVideoState({ embedUrl: '', m3u8Url: '', movieName: '', movieSlug: '', epName: '', epSlug: '', serverIdx: 0, source: '' });
  }, []);

  /**
   * Không cần gọi thủ công nữa.
   * PersistentPlayer tự dùng effectiveIsPiP = isPiP && !playerSlot.
   * Giữ lại để tương thích nếu cần.
   */
  const expandPiP = useCallback(() => setIsPiP(false), []);

  return (
    <PiPContext.Provider value={{
      video, isPiP, hasStarted, setHasStarted,
      playerSlot,
      registerSlot,
      registerVideo, startVideo,
      startPiP, stopPiP, expandPiP,
    }}>
      {children}
    </PiPContext.Provider>
  );
}

export const usePiP = () => {
  const ctx = useContext(PiPContext);
  if (!ctx) throw new Error('usePiP must be used within PiPProvider');
  return ctx;
};
