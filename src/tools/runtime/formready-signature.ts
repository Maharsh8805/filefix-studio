import { SignatureEditor } from '@/components/formready/photo-editor';
import {
  FORM_DEFAULTS,
  FORM_FIELDS,
  checkForm,
  formShape,
  runFormImage,
  type FormSettings,
} from './formready-shared';
import { maxFileMB } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

type Settings = FormSettings & { clean: boolean; trim: boolean };

export const runtime = defineRuntime<Settings>({
  schema: checkForm(formShape.extend({ clean: z.boolean(), trim: z.boolean() })),
  defaults: { ...FORM_DEFAULTS, unit: 'px', width: null, height: null, clean: true, trim: true },
  maxFileMB,
  Editor: SignatureEditor,
  fields: [
    {
      key: 'clean',
      label: 'White background, darker ink',
      control: 'toggle',
      hint: 'Removes shadows and paper colour.',
    },
    {
      key: 'trim',
      label: 'Trim empty space',
      control: 'toggle',
      hint: 'Cuts close to the ink on every side.',
    },
    ...FORM_FIELDS,
  ],
  run: async ([file], { clean, trim, ...settings }, context) => [
    await runFormImage(file!, settings, 'contain', 'signature', context, {
      signature: { clean, trim },
    }),
  ],
});
