const FONT = '"Arial", "Noto Sans", "Nirmala UI", system-ui, sans-serif';
const LETTER_HEIGHT = 160;
const LONGEST = 3000;

/** Draws the words on a clear background. Runs on the page, which can show any script the device has. */
export async function drawWatermark(text: string, colour: string): Promise<ArrayBuffer> {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  context.font = `bold ${LETTER_HEIGHT}px ${FONT}`;
  const natural = context.measureText(text).width;
  const size = LETTER_HEIGHT * Math.min(1, LONGEST / natural);
  canvas.width = Math.ceil((natural * size) / LETTER_HEIGHT + size * 0.2);
  // Room for the marks above and below Hindi letters.
  canvas.height = Math.ceil(size * 1.5);
  context.font = `bold ${size}px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = colour;
  context.fillText(text, canvas.width / 2, canvas.height / 2);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  return blob!.arrayBuffer();
}
