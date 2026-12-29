import { useEffect, useMemo, useState } from 'react';
import { AppState, TextStyle } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as Font from 'expo-font';

const ITALIC = 'ArkhamTextSC-Italic';
const BOLD_ITALIC = 'ArkhamTextSC-BoldItalic';

// Too large to bundle, so they are downloaded on demand and cached by URL.
// Upload regenerated fonts under new names, since cached copies are never refreshed.
const FONT_BASE_URL = 'https://static.arkhamcards.com/fonts';

const regular: TextStyle = { fontFamily: 'PingFangTC', fontWeight: '400', fontStyle: 'normal' };
const bold: TextStyle = { ...regular, fontWeight: '700' };
const italic: TextStyle = { fontFamily: ITALIC, fontStyle: 'italic', fontWeight: '400' };
const boldItalic: TextStyle = { fontFamily: BOLD_ITALIC, fontStyle: 'italic', fontWeight: '700' };

export type ChineseCardFonts = Record<'regular' | 'bold' | 'italic' | 'bolditalic', TextStyle>;

export function useSimplifiedChineseCardFonts(enabled: boolean): ChineseCardFonts | undefined {
  const [italicLoaded, setItalicLoaded] = useState(false);
  const [boldItalicLoaded, setBoldItalicLoaded] = useState(false);
  const ready = italicLoaded && boldItalicLoaded;

  useEffect(() => {
    if (!enabled || ready) {
      return;
    }
    let disposed = false;
    const createLoader = (name: string, markLoaded: (loaded: boolean) => void) => {
      let loaded = false;
      let loading = false;
      let retryRequested = false;
      return async function load(): Promise<void> {
        if (disposed || loaded) {
          return;
        }
        if (loading) {
          // Reconnection can precede rejection of the interrupted download.
          retryRequested = true;
          return;
        }
        loading = true;
        try {
          await Font.loadAsync(name, `${FONT_BASE_URL}/${name}.ttf`);
          if (!Font.getLoadedFonts().includes(name)) {
            throw new Error('Font alias missing after registration');
          }
          loaded = true;
          if (!disposed) {
            markLoaded(true);
          }
        } catch (error) {
          console.warn(`Failed to load ${name}: ${error}`);
        } finally {
          loading = false;
          if (retryRequested && !loaded && !disposed) {
            retryRequested = false;
            void load();
          }
        }
      };
    };
    const loadItalic = createLoader(ITALIC, setItalicLoaded);
    const loadBoldItalic = createLoader(BOLD_ITALIC, setBoldItalicLoaded);
    const retry = () => {
      void loadItalic();
      void loadBoldItalic();
    };

    // Start immediately so cached fonts also work offline.
    retry();
    let online: boolean | undefined;
    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = state.isConnected === true && state.isInternetReachable !== false;
      if (connected && online === false) {
        retry();
      }
      online = connected;
    });
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        retry();
      }
    });
    return () => {
      disposed = true;
      unsubscribe();
      subscription.remove();
    };
  }, [enabled, ready]);

  // Use the same bold fallback for the trait line and inline [[traits]].
  return useMemo(() => enabled ? {
    regular,
    bold,
    italic: italicLoaded ? italic : regular,
    bolditalic: boldItalicLoaded ? boldItalic : bold,
  } : undefined, [enabled, italicLoaded, boldItalicLoaded]);
}
