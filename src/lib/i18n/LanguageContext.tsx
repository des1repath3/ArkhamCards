import React from 'react';
import type { ChineseCardFonts } from '@styles/simplifiedChineseCardText';

export interface LanguageContextType {
  lang: string;
  useCardTraits: boolean;
  listSeperator: string;
  colon: string;
  usePingFang: boolean;
  chineseCardFonts?: ChineseCardFonts;
  audioLangs: string[];
  arkhamDbDomain: string;
}

export const LanguageContext = React.createContext<LanguageContextType>({ lang: 'en', useCardTraits: true, listSeperator: ', ', colon: ': ', usePingFang: false, arkhamDbDomain: 'https://arkhamdb.com', audioLangs: [] });

export default LanguageContext;
