/** Which board the machines hang on. */

import { writable } from 'svelte/store';
import { themes, type Theme } from '$lib/themes/index.js';

const KEY = 'mycelium-board';

const find = (id: string | null) => themes.find((t) => t.id === id);

/** The board someone last chose on this device. */
function remembered(): Theme | undefined {
  try {
    return find(localStorage.getItem(KEY));
  } catch {
    return undefined; // no storage here, or it isn't allowed
  }
}

export const activeTheme = writable<Theme>(remembered() ?? themes[0]);

/** Show a board. One that no longer exists gives the default. Returns the id shown. */
export function setTheme(id: string): string {
  const theme = find(id) ?? themes[0];
  activeTheme.set(theme);
  return theme.id;
}

/** Keep a choice for next time. Opening a save shows its board without choosing it. */
export function rememberTheme(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // It lasts until the page closes
  }
}
