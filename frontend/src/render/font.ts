/**
 * The one typeface used everywhere in the game: Fredoka, a rounded font bundled with the game
 * (@fontsource-variable/fredoka, SIL Open Font License). The page CSS uses the same stack.
 */
export const GAME_FONT = '"Fredoka Variable", "Fredoka", "Arial Rounded MT Bold", system-ui, sans-serif';

/** Canvas text can only use a font once the browser has loaded it; wait for every weight we draw. */
export async function loadGameFont(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 32px "Fredoka Variable"`, 'SNOWFALL 0123456789x,.·/')));
  } catch {
    // Falls back to the next font in the stack.
  }
}
