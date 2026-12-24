import type { ToolContent } from '../tools';

type HindiPage = {
  name: string;
  /** Short name for the menu. */
  menu: string;
  seo: { title: string; h1: string; description: string };
  load: () => Promise<ToolContent>;
};

const load = (module: Promise<unknown>) => module as Promise<ToolContent>;

export const HINDI_HOME = {
  path: '/hi/formready',
  seo: {
    title: 'फ़ॉर्म के लिए फ़ोटो, हस्ताक्षर, PDF',
    h1: 'किसी भी फ़ॉर्म के लिए फ़ोटो, हस्ताक्षर और PDF तैयार करें',
    description:
      'परीक्षा, नौकरी, कॉलेज और सरकारी फ़ॉर्म के लिए फ़ोटो, हस्ताक्षर और दस्तावेज़ सही KB और पिक्सेल में तैयार करें। कुछ भी अपलोड नहीं होता।',
  },
};

/** Tool id to its Hindi page. The address is the English one with /hi in front. */
export const hindiPages: Record<string, HindiPage> = {
  'formready-photo-size': {
    name: 'फ़ोटो साइज़ बदलें',
    menu: 'फ़ोटो',
    seo: {
      title: 'फ़ॉर्म के लिए फ़ोटो का साइज़',
      h1: 'आवेदन फ़ॉर्म के लिए फ़ोटो का साइज़ बदलें',
      description:
        'फ़ॉर्म में माँगे गए पिक्सेल या सेंटीमीटर, DPI और KB में फ़ोटो तैयार करें। चेहरा सही जगह रखने के लिए घेरा भी दिखता है।',
    },
    load: () => load(import('./photo-size.mdx')),
  },
  'formready-signature': {
    name: 'हस्ताक्षर का साइज़ बदलें',
    menu: 'हस्ताक्षर',
    seo: {
      title: 'फ़ॉर्म के लिए सिग्नेचर का साइज़',
      h1: 'ऑनलाइन फ़ॉर्म के लिए हस्ताक्षर तैयार करें',
      description:
        'हस्ताक्षर की फ़ोटो को साफ़ करें, खाली जगह हटाएँ और फ़ॉर्म में माँगे गए पिक्सेल और KB में सफ़ेद बैकग्राउंड पर सेव करें।',
    },
    load: () => load(import('./signature.mdx')),
  },
  'formready-exact-kb': {
    name: 'फ़ोटो को सही KB में लाएँ',
    menu: 'KB',
    seo: {
      title: 'फ़ोटो का KB कम करें',
      h1: 'फ़ोटो को तय KB के बीच लाएँ',
      description:
        'कम से कम और ज़्यादा से ज़्यादा KB लिखें और फ़ोटो उसी के बीच पाएँ। आवेदन पोर्टल पर अपलोड करने के लिए तैयार।',
    },
    load: () => load(import('./exact-kb.mdx')),
  },
  'formready-pdf-size': {
    name: 'PDF का साइज़ घटाएँ',
    menu: 'PDF',
    seo: {
      title: 'आवेदन के लिए PDF का साइज़ घटाएँ',
      h1: 'आवेदन के लिए PDF का साइज़ कम करें',
      description:
        'सर्टिफ़िकेट और मार्कशीट की PDF को 100 KB, 200 KB, 500 KB या 1 MB से कम करें, फिर पोर्टल पर अपलोड करें।',
    },
    load: () => load(import('./pdf-size.mdx')),
  },
  'formready-images-to-pdf': {
    name: 'फ़ोटो से PDF बनाएँ',
    menu: 'फ़ोटो से PDF',
    seo: {
      title: 'सर्टिफ़िकेट की फ़ोटो से PDF',
      h1: 'सर्टिफ़िकेट की फ़ोटो से एक PDF बनाएँ',
      description:
        'सर्टिफ़िकेट और मार्कशीट की फ़ोटो को सही क्रम में जोड़कर एक A4 PDF बनाएँ, और चाहें तो KB सीमा भी तय करें।',
    },
    load: () => load(import('./images-to-pdf.mdx')),
  },
};

export const hindiPath = (path: string) => `/hi${path}`;
