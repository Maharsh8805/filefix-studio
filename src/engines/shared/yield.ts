/**
 * Call between steps of a long job. An engine running on the page itself, because the browser's
 * workers can't draw, would otherwise block clicks (including Cancel) and progress updates.
 */
export async function letPageRespond(): Promise<void> {
  if (typeof OffscreenCanvas !== 'undefined') return;
  await new Promise((resolve) => setTimeout(resolve, 0));
}
