import { PhotoEditor } from '@/components/formready/photo-editor';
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

export const runtime = defineRuntime<FormSettings>({
  schema: checkForm(formShape),
  // A common ID photo shape to start from. The page says to replace it with the form's own size.
  defaults: { ...FORM_DEFAULTS, unit: 'cm', width: 3.5, height: 4.5 },
  maxFileMB,
  Editor: PhotoEditor,
  fields: FORM_FIELDS,
  run: async ([file], settings, context) => [
    await runFormImage(file!, settings, 'cover', 'photo', context),
  ],
});
