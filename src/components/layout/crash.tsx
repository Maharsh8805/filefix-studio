'use client';

/** Shown inside the normal header and footer if a page stops working. */
export default function Crash() {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <h1 className="painted text-[2.35rem] on-page sm:text-6xl">Sorry, something broke</h1>
      <p className="mt-5 text-xl">
        The page stopped working. Your file is safe where it was: nothing was sent anywhere. Reload
        the page to start again.
      </p>
      <button
        type="button"
        onClick={() => location.reload()}
        className="mt-7 inline-flex min-h-14 press items-center rounded-xl bg-primary px-8 text-xl font-bold text-primary-foreground hover:bg-primary-hover"
      >
        Reload the page
      </button>
    </div>
  );
}
