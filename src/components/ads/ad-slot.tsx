/** Marks where an ad will go. It shows in development only until ads are built in M5. */
export function AdSlot({ slot, reservedHeight }: { slot: string; reservedHeight: number }) {
  if (process.env.NODE_ENV !== 'development') return null;
  return (
    <div
      aria-hidden
      style={{ minHeight: reservedHeight }}
      className="mt-6 flex items-center justify-center border border-dashed text-sm text-muted-foreground"
    >
      Ad space: {slot}
    </div>
  );
}
