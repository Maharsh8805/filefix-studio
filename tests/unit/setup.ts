import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

/** Neither jsdom nor Node has ImageData. The codecs need only these three properties. */
class TestImageData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  constructor(first: Uint8ClampedArray | number, second: number, third?: number) {
    if (typeof first === 'number') {
      [this.width, this.height] = [first, second];
      this.data = new Uint8ClampedArray(first * second * 4);
    } else {
      [this.data, this.width] = [first, second];
      this.height = third ?? first.length / 4 / second;
    }
  }
}
globalThis.ImageData = TestImageData as unknown as typeof ImageData;

afterEach(() => {
  cleanup();
  if (typeof window !== 'undefined') window.localStorage.clear();
});
