import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageCompress: ToolDefinition = {
  id: 'image-compress',
  name: 'Image Compressor',
  mode: 'filefix',
  category: 'image',
  slug: 'compress',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Image Compressor: Exact KB Size',
    h1: 'Compress images to an exact size',
    description:
      'Compress JPG, PNG, WEBP and AVIF images to an exact size in KB or MB. Free, private and works in batches.',
    keywords: ['image compressor', 'compress image to exact kb'],
  },
  variants: [
    {
      slug: 'compress-to-20kb',
      presetSettings: {
        mode: 'size',
        target: 20,
        unit: 'KB',
      },
      seo: {
        title: 'Compress Image to 20KB',
        h1: 'Compress an image to 20KB',
        description:
          'Reduce a JPG, PNG or WEBP image to under 20KB in your browser. See the exact final size before you download it.',
        keywords: ['compress image to 20kb', 'image under 20kb'],
      },
    },
    {
      slug: 'compress-to-50kb',
      presetSettings: {
        mode: 'size',
        target: 50,
        unit: 'KB',
      },
      seo: {
        title: 'Compress Image to 50KB',
        h1: 'Compress an image to 50KB',
        description:
          'Reduce a JPG, PNG or WEBP image to under 50KB in your browser. See the exact final size before you download it.',
        keywords: ['compress image to 50kb', 'image under 50kb'],
      },
    },
    {
      slug: 'compress-to-100kb',
      presetSettings: {
        mode: 'size',
        target: 100,
        unit: 'KB',
      },
      seo: {
        title: 'Compress Image to 100KB',
        h1: 'Compress an image to 100KB',
        description:
          'Reduce a JPG, PNG or WEBP image to under 100KB in your browser. See the exact final size before you download it.',
        keywords: ['compress image to 100kb', 'image under 100kb'],
      },
    },
    {
      slug: 'compress-to-200kb',
      presetSettings: {
        mode: 'size',
        target: 200,
        unit: 'KB',
      },
      seo: {
        title: 'Compress Image to 200KB',
        h1: 'Compress an image to 200KB',
        description:
          'Reduce a JPG, PNG or WEBP image to under 200KB in your browser. See the exact final size before you download it.',
        keywords: ['compress image to 200kb', 'image under 200kb'],
      },
    },
  ],
  related: ['image-resize', 'image-convert', 'image-crop', 'formready-exact-kb'],
  status: 'live',
};
