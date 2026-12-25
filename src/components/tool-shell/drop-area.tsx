import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';

export const DROP_TEXT = {
  choose: 'Choose files',
  chooseOne: 'Choose a file',
  drop: 'or drop them here, or paste from the clipboard',
  dropOne: 'or drop it here, or paste from the clipboard',
  loading: 'Loading tool…',
  failed: 'The tool didn’t load. Check your connection.',
  retry: 'Try again',
};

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
      data-drag={isDragActive}
      className="frame flex min-h-72 flex-col items-center justify-center gap-3 px-6 py-9 text-center on-paper"
    >
      <input
        {...getInputProps({ accept: accepts.join(','), multiple })}
        aria-label={DROP_TEXT.choose}
      />
      <button
        type="button"
        onClick={open}
        disabled={waiting !== undefined}
        className="h-14 press rounded-xl bg-primary px-9 text-xl font-semibold text-primary-foreground hover:bg-primary-hover"
      >
        {waiting ?? (multiple ? DROP_TEXT.choose : DROP_TEXT.chooseOne)}
      </button>
      <p className="text-lg">{multiple ? DROP_TEXT.drop : DROP_TEXT.dropOne}</p>
      {children}
    </div>
  );
}
