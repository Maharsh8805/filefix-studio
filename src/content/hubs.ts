import type { FileFixCategory } from '@/tools/types';
import type { Faq } from './tools';

/** Questions for the pages that lead to tools. Drafts, like the rest of the copy: not reviewed yet. */
export const homeFaqs: Faq[] = [
  {
    question: 'Is it really free?',
    answer:
      'Yes. Every tool is free, with no account, no daily limit and no watermark on your file. We plan to cover our costs with ads beside the tools.',
  },
  {
    question: 'Where do my files go?',
    answer:
      'Nowhere. The tool runs inside your browser and works on the file where it is. Nothing is sent to a server, so there is no copy for us to keep or delete.',
  },
  {
    question: 'How large can a file be?',
    answer:
      'That depends on your device, because it does the work. Each tool shows its limit under the button. A computer can handle more than a phone.',
  },
  {
    question: 'Can I do many files at once?',
    answer:
      'Yes, with most tools. Choose them all together, use the same settings for each, and download everything as one ZIP. If one file has a problem, the others still finish.',
  },
  {
    question: 'Do I need to install anything?',
    answer:
      'No. Some tools fetch the program they need the first time you use them, and keep it in your browser. The next time is quicker.',
  },
  {
    question: 'Does it work on a phone?',
    answer:
      'Yes, in an up-to-date browser. Long videos and very large PDFs are easier on a computer, which has more memory.',
  },
];

export const formFaqs: Faq[] = [
  {
    question: 'Is FormReady connected to an exam board or a government office?',
    answer:
      'No. It’s an independent tool that prepares your files. You still submit them yourself on the official website.',
  },
  {
    question: 'Where do I find the right sizes?',
    answer:
      'In the official notice or on the upload page of your form. Look for the KB limit, the width and height, the format and the background, then type them in here.',
  },
  {
    question: 'Will the portal accept my file?',
    answer:
      'If it matches the limits you typed in, it should pass the automatic checks. A person may still look at the lighting, the background or how recent the photo is, and no tool can promise that.',
  },
  {
    question: 'What if my photo is below the minimum KB?',
    answer:
      'It’s saved at a higher quality first. If that isn’t enough, blank data is added to reach the minimum. The picture looks the same.',
  },
  {
    question: 'Is it safe to use my ID and certificates here?',
    answer:
      'They’re never uploaded. The work happens in your browser, on your own device. On a shared computer, delete the downloaded files when you’ve finished.',
  },
  {
    question: 'Can I do this on my phone?',
    answer:
      'Yes. Take the photo or pick it from your gallery, set the limits and save the result to your phone, ready to upload.',
  },
];

export const categoryFaqs: Record<FileFixCategory, Faq[]> = {
  image: [
    {
      question: 'Which image tool do I need?',
      answer:
        'If a website says the file is too large, use the Image Compressor. If it asks for a width and height, use the Image Resizer. If it refuses the format, use the Image Converter.',
    },
    {
      question: 'Can I open iPhone photos here?',
      answer:
        'Yes. The image tools read HEIC, the format iPhones use, along with JPG, PNG, WEBP and AVIF.',
    },
    {
      question: 'Do I lose quality?',
      answer:
        'JPG, WEBP and AVIF give up a little detail for a smaller file. You can compare the result with the original before you download it. Keep the original as well.',
    },
    {
      question: 'What is the difference between resizing and compressing?',
      answer:
        'Resizing changes how many pixels a picture has. Compressing keeps the pixels and stores them in less space. Very small KB targets may need both, and the compressor does that for you.',
    },
  ],
  video: [
    {
      question: 'Why is my video taking so long?',
      answer:
        'Your own device does the work, so it depends on the length of the video, its resolution and how fast the device is. Keep the tab open and in front until it finishes.',
    },
    {
      question: 'Should I trim or compress first?',
      answer:
        'Trim first. A shorter video gets more data for each second, so it looks better at the same size.',
    },
    {
      question: 'Which format should I save?',
      answer: 'MP4 plays almost everywhere. Choose WEBM if a website asks for it.',
    },
    {
      question: 'Can you download videos from other websites?',
      answer:
        'No, and we don’t plan to. These tools work on videos that you already have and have the right to use.',
    },
  ],
  audio: [
    {
      question: 'Which audio format should I choose?',
      answer:
        'MP3 plays everywhere. M4A is a little smaller at the same quality. WAV and FLAC keep every detail, so choose them if you plan to edit the recording again.',
    },
    {
      question: 'Can I clean up a noisy recording?',
      answer:
        'The Noise Remover takes out steady sounds such as a fan or traffic. The Voice Enhancer does that too, then sharpens speech and evens out the volume.',
    },
    {
      question: 'How do I get the sound out of a video?',
      answer: 'Use Video to MP3. You can save the sound as MP3, M4A or WAV and then trim it here.',
    },
    {
      question: 'Does changing the speed change the pitch?',
      answer: 'No. Voices keep their normal pitch when you speed a recording up or slow it down.',
    },
  ],
  pdf: [
    {
      question: 'My PDF is too large to upload. What should I do?',
      answer:
        'Use the PDF Compressor and type in the limit. It tries to keep the text as text, and turns pages into pictures only if there is no other way to reach the size.',
    },
    {
      question: 'Are my documents private?',
      answer:
        'Yes. They open in your browser and are never uploaded, which matters for bank statements, contracts and certificates.',
    },
    {
      question: 'Can I open a PDF that has a password?',
      answer:
        'If you know the password, the PDF Unlocker saves a copy without it. It can’t find a password that you don’t know.',
    },
    {
      question: 'How do I put photos and pages together?',
      answer:
        'Turn the photos into a PDF with JPG to PDF, then join everything with the PDF Merger.',
    },
  ],
};
