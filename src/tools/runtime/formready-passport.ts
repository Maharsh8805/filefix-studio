import { makeIdPhotoFrom } from '@/engines/ai/client';
import { PAPERS, type Paper } from '@/engines/ai/id-photo';
import { colour, toColour } from './ai-shared';
import { RANGE_ERROR, framePixels, inOrder, optionalKB } from './formready-shared';
import { imageLimits, maxFileMB, notesFor } from './image-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const side = z
  .number('Enter a size.')
  .positive('Enter a number above 0.')
  .max(5000, 'That number is too large.');

const schema = z
  .object({
    unit: z.enum(['px', 'cm']),
    width: side,
    height: side,
    dpi: z.number('Enter a DPI.').min(72, 'Enter 72 or more.').max(600, 'Enter 600 or less.'),
    head: z.number().min(40).max(85),
    background: z.enum(['white', 'custom', 'keep']),
    colour,
    minKB: optionalKB,
    maxKB: optionalKB,
    sheet: z.enum(['none', '4', '6', '8']),
    paper: z.enum(['4x6', 'a4']),
  })
  .refine(inOrder, RANGE_ERROR);

const PAPER_NAMES: Record<Paper, string> = {
  '4x6': '4 × 6 inch (10 × 15 cm)',
  a4: 'A4',
};

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  // A common ID photo shape to start from. The page says to replace it with the official size.
  defaults: {
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 300,
    head: 70,
    background: 'white',
    colour: '#dbeafe',
    minKB: null,
    maxKB: null,
    sheet: 'none',
    paper: '4x6',
  },
  maxFileMB,
  fields: [
    {
      key: 'unit',
      label: 'Measure in',
      control: 'select',
      options: [
        { value: 'cm', label: 'Centimetres' },
        { value: 'px', label: 'Pixels' },
      ],
    },
    { key: 'dpi', label: 'DPI', control: 'number', min: 72, max: 600 },
    { key: 'width', label: 'Width', control: 'number', min: 0, max: 5000, step: 0.1 },
    { key: 'height', label: 'Height', control: 'number', min: 0, max: 5000, step: 0.1 },
    {
      key: 'head',
      label: 'Head height, as % of the photo',
      control: 'range',
      min: 40,
      max: 85,
      hint: 'From the chin to the top of the hair. Use the figure in your official instructions.',
    },
    {
      key: 'background',
      label: 'Background',
      control: 'select',
      options: [
        { value: 'white', label: 'White' },
        { value: 'custom', label: 'Another colour' },
        { value: 'keep', label: 'Keep the original' },
      ],
    },
    {
      key: 'colour',
      label: 'Colour',
      control: 'color',
      when: ({ background }) => background === 'custom',
    },
    {
      key: 'minKB',
      label: 'Minimum size',
      control: 'number',
      min: 0,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
    {
      key: 'maxKB',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
    {
      key: 'sheet',
      label: 'Print sheet',
      control: 'select',
      options: [
        { value: 'none', label: 'No, only the photo' },
        ...['4', '6', '8'].map((value) => ({ value, label: `${value} photos on a page` })),
      ],
    },
    {
      key: 'paper',
      label: 'Paper',
      control: 'select',
      options: (Object.keys(PAPERS) as Paper[]).map((value) => ({
        value,
        label: PAPER_NAMES[value],
      })),
      when: ({ sheet }) => sheet !== 'none',
    },
  ],
  run: async ([file], settings, { onProgress, signal }) => {
    const { dpi, head, background, minKB, maxKB, sheet, paper } = settings;
    const { width, height } = framePixels(settings)!;
    const {
      photo,
      sheet: page,
      ...found
    } = await makeIdPhotoFrom(
      file!,
      {
        width,
        height,
        dpi,
        headShare: head / 100,
        fill:
          background === 'keep'
            ? null
            : toColour(background === 'white' ? '#ffffff' : settings.colour),
        output: {
          format: 'jpg',
          quality: 95,
          dpi,
          keepSize: true,
          target: maxKB ? { maxKB, minKB: minKB ?? undefined } : undefined,
          maxMegapixels: imageLimits().maxMegapixels,
        },
        sheet: sheet === 'none' ? undefined : { copies: Number(sheet), paper },
      },
      signal,
      onProgress,
    );
    const notes = notesFor(photo);
    if (found.faces > 1) {
      notes.push(
        'More than one face was found, so the largest was used. Try a photo of one person.',
      );
    }
    if (found.cutShort) {
      notes.push(
        'Your picture ends too close to the chin to fill this shape. Use one that shows the shoulders, or raise the head height.',
      );
    }
    const results: ToolResult[] = [
      {
        blob: new Blob([photo.bytes], { type: 'image/jpeg' }),
        fileName: `${stem(file!)}-photo.jpg`,
        details: [`${photo.width} × ${photo.height}`, `${dpi} DPI`, 'JPG'],
        target:
          maxKB && photo.fit
            ? {
                met: photo.fit === 'met',
                label: minKB ? `between ${minKB} and ${maxKB} KB` : `under ${maxKB} KB`,
              }
            : undefined,
        notes,
      },
    ];
    if (page) {
      results.push({
        blob: new Blob([page.bytes], { type: 'image/jpeg' }),
        fileName: `${stem(file!)}-sheet.jpg`,
        details: [`${sheet} photos on ${PAPER_NAMES[paper]}`, 'JPG'],
        notes: ['Print at 100% or “actual size”. “Fit to page” would change the photo size.'],
      });
    }
    return results;
  },
});
