import { oldPanels, shared } from '../shared.js';
import type { Theme } from '../types.js';

export const navy: Theme = {
  id: 'navy',
  name: 'Navy',
  properties: {
    ...shared,
    ...oldPanels,
    '--board': '#2a2a57',
    '--board-hole': '#14142f',
    '--board-rim': '#3f3f74',
    '--board-shadow': '10 8 34',
  },
};
