import { createContext, useContext } from 'react';

import type { HueName } from '@/constants/theme';

/**
 * The colour of the lesson on screen: its track's (design.md), or ink where no track applies.
 * Primary buttons, the progress bar and the word card take it, so steps need no colour prop.
 */
export const LessonHue = createContext<HueName>('ink');

export function useLessonHue(): HueName {
  return useContext(LessonHue);
}
