/** Shown wherever limits are placeholders that nobody has compared with the source yet. */
export function UnverifiedNote({ children }: { children: string }) {
  return (
    <p
      role="note"
      className="mt-5 rounded-xl border-2 border-amber-600 bg-amber-50 p-4 font-semibold text-amber-950 dark:bg-amber-950 dark:text-amber-100"
    >
      {children}
    </p>
  );
}
