let files: File[] = [];

/** Carries files chosen on the home page to the tool's page. They stay in this tab's memory. */
export function handOver(chosen: File[]) {
  files = chosen;
}

/** Gives the files to whichever tool asks first. */
export function takeOver(): File[] {
  const taken = files;
  files = [];
  return taken;
}
