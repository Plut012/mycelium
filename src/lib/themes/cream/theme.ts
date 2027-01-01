import { oldPanels, shared } from '../shared.js';
import type { Theme } from '../types.js';

export const cream: Theme = {
  id: 'cream',
  name: 'Cream',
  properties: {
    ...shared,
    ...oldPanels,
    '--board': '#eadfc2',
    '--board-hole': '#a3936f',
    '--board-rim': '#f8f0d9',
    '--board-shadow': '88 66 30',
  },
};
