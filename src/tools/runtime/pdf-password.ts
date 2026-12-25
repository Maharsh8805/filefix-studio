import { lockPdfFile, unlockPdfFile } from '@/engines/pdf/client';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type ToolRuntime } from './types';
import { z } from './zod';

type Password = { password: string };

const passwordTool = (
  schema: ToolRuntime<Password>['schema'],
  hint: string,
  change: typeof lockPdfFile,
  suffix: string,
  notes: string[],
) =>
  defineRuntime<Password>({
    schema,
    defaults: { password: '' },
    maxFileMB: maxPdfMB,
    fields: [{ key: 'password', label: 'Password', control: 'password', hint }],
    run: async ([file], { password }, { onProgress, signal }) => {
      const { bytes, pages } = await change(file!, password, signal, onProgress);
      return [
        {
          blob: pdfBlob(bytes),
          fileName: `${stem(file)}-${suffix}.pdf`,
          details: [pageCount(pages)],
          notes,
        },
      ];
    },
  });

/** PDF readers disagree about how to handle other letters, which could shut the owner out. */
const PLAIN = /^[\x21-\x7e]([\x20-\x7e]*[\x21-\x7e])?$/;

export const lock = passwordTool(
  z.object({
    password: z
      .string()
      .min(1, 'Enter a password.')
      .max(60, 'Use 60 characters or fewer.')
      .regex(PLAIN, 'Use English letters, numbers and symbols, without a space at either end.'),
  }),
  'Write it down somewhere safe. Nobody can recover it, including us.',
  lockPdfFile,
  'locked',
  ['Before you delete the original, check that this copy opens with your password.'],
);

export const unlock = passwordTool(
  z.object({ password: z.string().min(1, 'Enter the password of this PDF.') }),
  'The one you type to open the file. It stays on your device.',
  unlockPdfFile,
  'unlocked',
  ['This copy opens without a password, so take care where you share it.'],
);
