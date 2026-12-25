import Link from 'next/link';

const JOBS = [
  { job: 'Photo under 50 KB', href: '/image/compress-to-50kb' },
  { job: 'Many PDFs joined into one', href: '/pdf/merge' },
  { job: 'Video cut to length', href: '/video/trim' },
  { job: 'Sheet of passport photos', href: '/formready/passport-photo-maker' },
  { job: 'Whole folder converted', href: '/image/bulk-convert' },
];
const NEVER = ['Account or email address', 'Watermark on your file', 'File sent to a server'];

const row = 'flex items-end gap-2 py-1.5 text-lg leading-snug font-semibold';
const Dots = () => (
  <span aria-hidden className="mb-1.5 min-w-4 grow border-b-[3px] border-dotted border-white/45" />
);

/** The painted price board that hangs in every copy shop. */
export function RateList() {
  return (
    <div className="relative rounded-2xl border-[7px] border-[#ffcb3d] p-5 panel [--field:#1b37b0] [--letters:#ffd84d] [--on-field:#fff] [--shade:#0c1a63] sm:p-8 dark:[--field:#17246b]">
      <h3 className="text-center painted text-4xl sm:text-5xl">Rate list</h3>
      <ul className="mt-5">
        {JOBS.map(({ job, href }) => (
          <li key={job}>
            <Link href={href} className={`group ${row}`}>
              <span className="decoration-2 underline-offset-4 group-hover:underline">{job}</span>
              <Dots />
              <span className="font-sign text-xl font-normal text-letters">Free</span>
            </Link>
          </li>
        ))}
        {NEVER.map((item) => (
          <li key={item} className={row}>
            <span>{item}</span>
            <Dots />
            <span className="font-sign text-xl font-normal text-[#ff9fc4]">Never</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t-2 border-white/30 pt-4 text-center text-lg">
        Fixed rates. No bargaining needed.
      </p>
    </div>
  );
}
