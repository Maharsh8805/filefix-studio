import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageJoin: ToolDefinition = {
  id: 'image-join',
  name: 'Image Joiner',
  mode: 'filefix',
  category: 'image',
  slug: 'join',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Join Images into One Picture',
    h1: 'Join images into one picture',
    description:
      'Put two or more photos side by side or one below another in a single JPG or PNG. Nothing is cut off or stretched.',
    keywords: ['join images', 'merge images', 'combine photos', 'photos side by side', 'collage'],
  },
  variants: [
    {
      slug: 'join-photo-and-signature',
      presetSettings: { direction: 'column', gap: 'medium' },
      seo: {
        title: 'Join Photo and Signature in One Image',
        h1: 'Join a photo and signature into one image',
        description:
          'For forms that ask for one file with your photo and signature together. Set the order, the gap and a KB limit.',
        keywords: ['photo and signature in one image', 'combine photo and signature'],
      },
    },
  ],
  related: ['image-crop', 'image-compress', 'jpg-to-pdf', 'formready-signature'],
  status: 'live',
};
