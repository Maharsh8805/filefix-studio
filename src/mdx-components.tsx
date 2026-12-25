import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';

const components: MDXComponents = {
  h1: (props) => <h1 className="painted text-5xl on-page sm:text-6xl" {...props} />,
  h2: (props) => <h2 className="mt-12 text-3xl font-extrabold" {...props} />,
  h3: (props) => <h3 className="mt-6 text-xl font-bold" {...props} />,
  p: (props) => <p className="mt-4 text-lg leading-7" {...props} />,
  ul: (props) => <ul className="mt-4 list-disc space-y-2 pl-6 text-lg" {...props} />,
  ol: (props) => <ol className="steps mt-5 space-y-3 text-lg" {...props} />,
  a: ({ href = '', ...props }) => (
    <Link href={href} className="font-semibold text-primary underline" {...props} />
  ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
