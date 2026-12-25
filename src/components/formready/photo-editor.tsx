import { CropArea } from '@/components/tool-shell/crop-editor';
import { t } from '@/lib/translate';
import { framePixels, pictureFrame, type FormSettings } from '@/tools/runtime/formready-shared';
import type { EditorProps } from '@/tools/runtime/types';

/** The crop always has the shape the form asks for, so the result is never stretched. */
export function PhotoEditor({ file, settings, onChange }: EditorProps<FormSettings>) {
  const frame = framePixels(settings);
  const ratio = frame && frame.width / frame.height;
  return (
    <div className="space-y-3">
      <p>
        {t(
          'Keep the whole face inside the oval. It’s only a guide, so follow your form if it gives a face size.',
        )}
      </p>
      <CropArea file={file} settings={settings} ratio={ratio} onChange={onChange} faceGuide />
    </div>
  );
}

/** The crop leaves out the strip, so the writing never covers the face. */
export function NamedPhotoEditor({
  file,
  settings,
  onChange,
}: EditorProps<FormSettings & { name: string; date: string }>) {
  const picture = pictureFrame(settings, settings.date.trim() ? 2 : 1);
  return (
    <div className="space-y-3">
      <p>
        {t('Keep the whole face inside the oval. The name goes on a white strip below this area.')}
      </p>
      <CropArea
        file={file}
        settings={settings}
        ratio={picture && picture.width / picture.height}
        onChange={onChange}
        faceGuide
      />
    </div>
  );
}

export function SignatureEditor({ file, settings, onChange }: EditorProps<FormSettings>) {
  return (
    <div className="space-y-3">
      <p>
        {t('Crop roughly around the ink. Leave out table edges, ruled lines and other writing.')}
      </p>
      <CropArea file={file} settings={settings} ratio={null} onChange={onChange} />
    </div>
  );
}
