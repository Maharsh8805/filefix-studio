import { Check, CircleAlert, Download, Wrench } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { downloadBlob, downloadZip } from '@/lib/download';
import { formatBytes } from '@/lib/format';
import type { ToolSetup } from '@/lib/requirements';
import { t } from '@/lib/translate';
import { track } from '@/lib/track';
import type { ToolResult } from '@/tools/runtime/types';
import { BeforeAfter } from './before-after';
import { BlobImage } from './blob-image';
import { CheckReport } from './check-report';
import { MediaPlayer } from './media-player';
import { PdfPreview } from './pdf-preview';
import { TextPreview } from './text-preview';
import type { Outcome } from './tool-app';

type Props = {
  toolId: string;
  outcomes: Outcome[];
  reportOnly?: boolean;
  onFix: (file: File, setup: ToolSetup) => void;
};

export function ResultView({ toolId, outcomes, reportOnly, onFix }: Props) {
  const [zipping, setZipping] = useState(false);
  const [zipFailed, setZipFailed] = useState(false);
  const results = outcomes.flatMap((outcome) => outcome.results);
  const single = outcomes.length === 1 && results.length === 1;

  async function downloadAll() {
    setZipping(true);
    setZipFailed(false);
    try {
      await downloadZip(results, 'filefix-studio.zip');
      track('batch_download', { tool: toolId, count: results.length });
    } catch {
      setZipFailed(true);
    }
    setZipping(false);
  }

  return (
    <div className="space-y-5">
      {results.length > 1 && (
        <div>
          <Button onClick={downloadAll} disabled={zipping} className="h-12 px-6 text-base">
            <Download aria-hidden /> {t(zipping ? 'Preparing ZIP…' : 'Download all (ZIP)')}
          </Button>
          {zipFailed && (
            <p role="alert" className="mt-2 text-sm font-medium">
              {t('The ZIP couldn’t be made. Download the files one at a time instead.')}
            </p>
          )}
        </div>
      )}
      <ul className={single ? '' : 'divide-y border-t'}>
        {outcomes.flatMap((outcome) =>
          outcome.error
            ? [
                <li key={outcome.id} className="py-5">
                  <Failure name={outcome.name} message={outcome.error} />
                </li>,
              ]
            : outcome.results.map((result, index) => (
                <li key={`${outcome.id}-${index}`} className={single ? '' : 'py-5'}>
                  <Result
                    toolId={toolId}
                    result={result}
                    source={outcome.results.length === 1 ? outcome.source : undefined}
                    single={single}
                    reportOnly={reportOnly}
                    onFix={onFix}
                  />
                </li>
              )),
        )}
      </ul>
    </div>
  );
}

function Failure({ name, message }: { name: string; message: string }) {
  return (
    <div className="flex gap-3">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-red-700 dark:text-red-300" />
      <div className="min-w-0">
        <p className="truncate font-semibold">{name}</p>
        <p>{t(message)}</p>
      </div>
    </div>
  );
}

function Preview({ blob, source }: { blob: Blob; source?: File }) {
  if (blob.type === 'application/pdf') return <PdfPreview blob={blob} />;
  const kind = blob.type.split('/')[0];
  if (kind === 'text') return <TextPreview blob={blob} />;
  if (kind === 'video' || kind === 'audio') {
    return <MediaPlayer blob={blob} kind={kind} label={t('Result')} />;
  }
  if (kind !== 'image') return null;
  if (source && !source.type.startsWith('video/')) {
    return <BeforeAfter before={source} after={blob} />;
  }
  return (
    <BlobImage blob={blob} alt={t('Result')} className="mx-auto max-h-[60vh] max-w-full border" />
  );
}

type ResultProps = Omit<Props, 'outcomes'> & {
  result: ToolResult;
  source?: File;
  single: boolean;
};

function Result({ toolId, result, source: original, single, reportOnly, onFix }: ResultProps) {
  const { blob, fileName, details, target, notes, checks, fix } = result;
  const source = reportOnly ? undefined : original;
  const sameKind = source && (blob.type === 'application/pdf') === /\.pdf$/i.test(source.name);
  const change = sameKind ? Math.round((1 - blob.size / source.size) * 100) : 0;
  // Pictures and videos leave room beside them, which keeps the download button in sight.
  const beside = single && /^(image|video)\//.test(blob.type);
  const summary = (
    <div className="space-y-4">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 ${
          beside && !checks ? '@4xl:flex-col @4xl:items-stretch @4xl:gap-6' : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-4">
          {!single && blob.type.startsWith('image/') && (
            <BlobImage
              blob={blob}
              alt=""
              loading="lazy"
              className="size-16 shrink-0 border bg-surface object-contain"
            />
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{fileName}</p>
            <p className="mt-1">
              <strong data-testid="result-size" className="text-3xl">
                {formatBytes(blob.size)}
              </strong>{' '}
              <span className="text-muted-foreground">
                {sameKind &&
                  t(`(was ${formatBytes(source.size)}${change > 0 ? `, ${change}% smaller` : ''})`)}
                {details.map((detail) => (
                  <Fragment key={detail}>
                    {' · '}
                    <span className="inline-block">{t(detail)}</span>
                  </Fragment>
                ))}
              </span>
            </p>
            {change > 0 && (
              <div aria-hidden className="mt-2 h-2 w-full max-w-72 rounded-full bg-primary-soft">
                <div
                  className="h-full min-w-1.5 rounded-full bg-primary"
                  style={{ width: `${100 - change}%` }}
                />
              </div>
            )}
            {target && (
              <p
                className={`mt-4 ml-1 inline-flex stamp items-center gap-1.5 px-3 py-1 font-heading text-lg leading-none font-bold ${
                  target.met
                    ? 'text-green-800 dark:text-green-300'
                    : 'text-red-800 dark:text-red-300'
                }`}
              >
                {target.met ? (
                  <Check aria-hidden className="size-4" />
                ) : (
                  <CircleAlert aria-hidden className="size-4" />
                )}
                {t(target.met ? `Yes, ${target.label}` : `Not ${target.label}`)}
              </p>
            )}
          </div>
        </div>
        {!reportOnly && (
          <Button
            variant={single ? 'default' : 'outline'}
            onClick={() => {
              downloadBlob(blob, fileName);
              track('download', { tool: toolId });
            }}
            aria-label={t(`Download ${fileName}`)}
            className={single ? 'h-15 px-10 text-xl' : ''}
          >
            <Download aria-hidden /> {t('Download')}
          </Button>
        )}
        {fix && original && (
          <Button onClick={() => onFix(original, fix)} className="h-12 px-6 text-base">
            <Wrench aria-hidden /> {t('Fix it')}
          </Button>
        )}
      </div>
      {notes.map((note) => (
        <p key={note} className="max-w-prose">
          {t(note)}
        </p>
      ))}
      {checks && <CheckReport checks={checks} />}
    </div>
  );
  return (
    <div className="@container">
      {single ? (
        <div
          className={
            beside
              ? `space-y-4 @4xl:grid @4xl:gap-10 @4xl:space-y-0 ${
                  checks
                    ? '@4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @4xl:items-start'
                    : '@4xl:grid-cols-[minmax(0,1fr)_21rem] @4xl:items-center'
                }`
              : 'space-y-4'
          }
        >
          <Preview blob={blob} source={sameKind ? source : undefined} />
          {summary}
        </div>
      ) : (
        summary
      )}
    </div>
  );
}
