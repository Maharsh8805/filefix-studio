import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/translate';

/** Showing a whole book at once would freeze the page. Copying and downloading give all of it. */
const MOST_SHOWN = 20_000;

export function TextPreview({ blob }: { blob: Blob }) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let current = true;
    void blob.text().then((value) => current && setText(value));
    return () => {
      current = false;
    };
  }, [blob]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied');
    } catch {
      setStatus(
        'Your browser didn’t allow copying. Select the text instead, or download the file.',
      );
    }
  }

  return (
    <div>
      <pre
        tabIndex={0}
        aria-label={t('Text from the PDF')}
        className="h-80 overflow-auto rounded-xl border-2 bg-paper p-4 font-sans whitespace-pre-wrap"
      >
        {text.slice(0, MOST_SHOWN)}
        {text.length > MOST_SHOWN && '…'}
      </pre>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={copy}>
          {t('Copy all text')}
        </Button>
        <p role="status">{t(status)}</p>
      </div>
    </div>
  );
}
