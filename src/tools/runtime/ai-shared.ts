import type { Colour } from '@/engines/ai/matte';
import { z } from './zod';

export const colour = z.string().regex(/^#[0-9a-f]{6}$/i, 'Choose a colour.');

export const toColour = (hex: string): Colour => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
