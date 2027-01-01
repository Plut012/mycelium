import type { Theme } from './types.js';
import { cream } from './cream/theme.js';
import { navy } from './navy/theme.js';

export type { Theme };
export { applyTheme } from './types.js';

/** The boards to choose from. The first is the default. */
export const themes: Theme[] = [navy, cream];
