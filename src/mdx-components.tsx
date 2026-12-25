import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';

const components: MDXComponents = {
  h1: (props) => (
    <h1 className="text-4xl font-extrabold tracking-[-0.012em] sm:text-5xl" {...props} />
  ),
  h2: (props) => <h2 className="mt-10 text-2xl font-bold" {...props} />,
  h3: (props) => <h3 className="mt-6 text-lg font-semibold" {...props} />,
  p: (props) => <p className="mt-4 leading-7" {...props} />,
  ul: (props) => <ul className="mt-4 list-disc space-y-2 pl-6" {...props} />,
  ol: (props) => <ol className="steps mt-5 space-y-3" {...props} />,
  a: ({ href = '', ...props }) => (
    <Link href={href} className="font-medium text-primary underline" {...props} />
  ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
