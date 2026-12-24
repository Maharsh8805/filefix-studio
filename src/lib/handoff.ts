let waiting: { files: File[]; path: string } | null = null;

/**
 * Carries files to the tool the visitor picked at `path`, or a page below it. They stay in this
 * tab's memory.
 */
export function handOver(files: File[], path: string) {
  waiting = { files, path };
}

/** Gives the files to the first tool that asks. Going somewhere else instead discards them. */
export function takeOver(): File[] {
  const taken = waiting;
  waiting = null;
  const here = location.pathname;
  if (!taken || (here !== taken.path && !here.startsWith(`${taken.path}/`))) return [];
  return taken.files;
}
