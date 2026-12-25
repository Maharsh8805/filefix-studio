import { NamedPhotoEditor } from '@/components/formready/photo-editor';
import { FORM_DEFAULTS, FORM_FIELDS, checkForm, formShape, runFormImage } from './formready-shared';
import { maxFileMB } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const schema = checkForm(
  formShape.extend({
    name: z.string().trim().min(1, 'Enter a name.').max(60, 'Use 60 letters or fewer.'),
    date: z.string().trim().max(30, 'Use 30 letters or fewer.'),
  }),
);

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { ...FORM_DEFAULTS, unit: 'cm', width: 3.5, height: 4.5, name: '', date: '' },
  maxFileMB,
  Editor: NamedPhotoEditor,
  fields: [
    {
      key: 'name',
      label: 'Name',
      control: 'text',
      hint: 'Spell it exactly as on your application.',
    },
    {
      key: 'date',
      label: 'Date (optional)',
      control: 'text',
      hint: 'The day the photo was taken, written the way your form shows it.',
    },
    ...FORM_FIELDS,
  ],
  run: async ([file], settings, context) => {
    const { name, date, ...form } = settings;
    const lines = [name, date].filter(Boolean);
    return [await runFormImage(file!, form, 'cover', 'named', context, { label: { lines } })];
  },
});
