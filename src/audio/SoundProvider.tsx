import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { SoundEngine, type SoundCue } from './soundEngine';

export type { SoundCue } from './soundEngine';

const STORAGE_KEY = 'portfolio:sound:v1';

interface SoundContextValue {
  readonly soundEnabled: boolean;
  readonly setSoundEnabled: (next: boolean) => void;
  readonly musicEnabled: boolean;
  readonly setMusicEnabled: (next: boolean) => void;
  readonly toggleMusic: () => void;
  readonly playSound: (cue: SoundCue) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

function readStoredPreference(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function storePreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

export function SoundProvider({ children }: PropsWithChildren): React.JSX.Element {
  const [soundEnabled, setSoundEnabledState] = useState(readStoredPreference);
  // A fresh visit is always silent until the visitor explicitly starts the score.
  const [musicEnabled, setMusicEnabledState] = useState(false);
  const musicEnabledRef = useRef(false);
  const engineRef = useRef<SoundEngine | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  const ensureEngine = useCallback((): SoundEngine => {
    const current = engineRef.current;
    if (current !== null) {
      return current;
    }

    const engine = new SoundEngine();
    engine.setHidden(document.hidden);
    engineRef.current = engine;
    return engine;
  }, []);

  const setMusicEnabled = useCallback((next: boolean) => {
    const active = ensureEngine().setMusicEnabled(next);
    musicEnabledRef.current = active;
    setMusicEnabledState(active);
  }, [ensureEngine]);

  const toggleMusic = useCallback(() => setMusicEnabled(!musicEnabledRef.current), [setMusicEnabled]);

  useEffect(() => {
    function removeUnlockListeners() {
      window.removeEventListener('pointerdown', unlockAudio, true);
      window.removeEventListener('keydown', unlockAudio, true);
    }

    function unlockAudio(event: Event) {
      if (!event.isTrusted || (!soundEnabledRef.current && !musicEnabledRef.current)) {
        return;
      }

      if (ensureEngine().unlock()) {
        removeUnlockListeners();
      }
    }

    const hide = () => engineRef.current?.setHidden(true);
    const visibility = () => engineRef.current?.setHidden(document.hidden);
    const navigate = (event: MouseEvent) => {
      if (!event.isTrusted || !soundEnabledRef.current || !(event.target instanceof Element)) return;
      const link = event.target.closest('.site-header a, .case-back, .lab__next, .lab__head a[href="#work"]');
      if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        ensureEngine().play('select');
      }
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', visibility);
    document.addEventListener('click', navigate);
    window.addEventListener('pointerdown', unlockAudio, true);
    window.addEventListener('keydown', unlockAudio, true);

    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', visibility);
      document.removeEventListener('click', navigate);
      removeUnlockListeners();

      const engine = engineRef.current;
      engineRef.current = null;
      engine?.dispose();
    };
  }, [ensureEngine]);

  const setSoundEnabled = useCallback(
    (next: boolean): void => {
      const previous = soundEnabledRef.current;
      if (previous === next) {
        return;
      }

      if (!next) {
        // Schedule the acknowledgement while sound is still considered active.
        ensureEngine().play('toggle-off');
      }

      soundEnabledRef.current = next;
      setSoundEnabledState(next);
      storePreference(next);

      if (next) {
        ensureEngine().play('toggle-on');
      }
    },
    [ensureEngine],
  );

  const playSound = useCallback(
    (cue: SoundCue): void => {
      if (soundEnabledRef.current) {
        ensureEngine().play(cue);
      }
    },
    [ensureEngine],
  );

  const value = useMemo<SoundContextValue>(
    () => ({ soundEnabled, setSoundEnabled, musicEnabled, setMusicEnabled, toggleMusic, playSound }),
    [playSound, setSoundEnabled, soundEnabled, musicEnabled, setMusicEnabled, toggleMusic],
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound(): SoundContextValue {
  const value = useContext(SoundContext);
  if (value === null) {
    throw new Error('useSound must be used inside a SoundProvider.');
  }

  return value;
}
