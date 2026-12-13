import { useEffect, useRef } from 'react';
import type { ActivityType } from '../types.js';

type ActivityCallback = (type: ActivityType, meta?: Record<string, unknown>) => void;

export function useActivityMonitor(enabled: boolean, onActivity: ActivityCallback) {
  const callbackRef = useRef(onActivity);
  callbackRef.current = onActivity;

  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        callbackRef.current('tab_switch');
        callbackRef.current('visibility_hidden');
      } else {
        callbackRef.current('visibility_visible');
      }
    };

    const handleBlur = () => callbackRef.current('window_blur');
    const handleFocus = () => callbackRef.current('window_focus');

    const handleFullscreenChange = () => {
      if (document.fullscreenElement) {
        callbackRef.current('fullscreen_enter');
      } else {
        callbackRef.current('fullscreen_exit');
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      callbackRef.current('copy_attempt');
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      callbackRef.current('paste_attempt');
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      callbackRef.current('right_click');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [enabled]);
}
