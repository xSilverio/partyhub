// Parti sırasında ekran kapanmasın. Desteklemeyen tarayıcıda sessizce geçilir.
import { useEffect } from 'preact/hooks';

export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const request = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      try {
        lock = await navigator.wakeLock?.request('screen');
      } catch {
        // pil tasarrufu vb. reddedebilir
      }
    };
    void request();
    // Sekme geri gelince ya da ilk dokunuşta yeniden istenir.
    document.addEventListener('visibilitychange', request);
    document.addEventListener('pointerdown', request);
    return () => {
      document.removeEventListener('visibilitychange', request);
      document.removeEventListener('pointerdown', request);
      void lock?.release().catch(() => {});
    };
  }, []);
}
