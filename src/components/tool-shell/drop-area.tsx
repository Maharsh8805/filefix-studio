import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';

type Props = {
  /** Keep this function the same between renders. */
  onFiles: (files: File[]) => void;
  accepts: string[];
  multiple: boolean;
  /** Replaces the button's text and disables it. */
  waiting?: string;
  children: ReactNode;
};

const noSubscription = () => () => {};

/** Takes files by button, by dropping them or by pasting. */
export function DropArea({ onFiles, accepts, multiple, waiting, children }: Props) {
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => onFiles([...(event.clipboardData?.files ?? [])]);
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [onFiles]);

  // File types are checked by content later, because browsers often report HEIC as unknown.
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: onFiles,
    multiple: true,
    noClick: true,
    noKeyboard: true,
  });

  return (
    <div
      {...getRootProps()}
      data-ready={ready}
      className={`flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
        isDragActive ? 'border-primary bg-primary-soft' : 'bg-surface'
      }`}
    >
      <input
        {...getInputProps({ accept: accepts.join(','), multiple })}
        aria-label="Choose files"
      />
      <button
        type="button"
        onClick={open}
        disabled={waiting !== undefined}
        className="h-12 rounded-lg bg-primary px-7 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        {waiting ?? (multiple ? 'Choose files' : 'Choose a file')}
      </button>
      <p>or drop {multiple ? 'them' : 'it'} here, or paste from the clipboard</p>
      {children}
    </div>
  );
}
