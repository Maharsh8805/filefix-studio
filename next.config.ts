import createMDX from '@next/mdx';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: false,
  images: { unoptimized: true },
  // For src/app/global-not-found.tsx, which says why.
  experimental: { globalNotFound: true },
};

export default createMDX({})(nextConfig);
