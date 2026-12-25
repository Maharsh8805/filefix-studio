'use client';

/** The last resort, when even the header can't be shown. It can't count on the stylesheet. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ font: '1.2rem/1.5 system-ui, sans-serif', padding: '3rem 1.5rem' }}>
        <title>Something broke | FileFix Studio</title>
        <h1>Sorry, something broke</h1>
        <p>
          Your file is safe where it was: nothing was sent anywhere. Reload the page to start again.
        </p>
        <button
          type="button"
          onClick={() => location.reload()}
          style={{ font: 'inherit', padding: '.6rem 1.2rem' }}
        >
          Reload the page
        </button>
      </body>
    </html>
  );
}
