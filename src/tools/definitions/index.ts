import type { ToolDefinition } from '../types';
import { imageCompress } from './image-compress';
import { imageResize } from './image-resize';
import { imageCrop } from './image-crop';
import { imageConvert } from './image-convert';
import { imageBulkConvert } from './image-bulk-convert';
import { videoToMp3 } from './video-to-mp3';
import { videoCompress } from './video-compress';
import { videoTrim } from './video-trim';
import { audioTrim } from './audio-trim';
import { audioConvert } from './audio-convert';
import { videoConvert } from './video-convert';
import { videoResize } from './video-resize';
import { videoSpeed } from './video-speed';
import { videoToGif } from './video-to-gif';
import { audioCompress } from './audio-compress';
import { audioSpeed } from './audio-speed';
import { audioDenoise } from './audio-denoise';
import { audioEnhance } from './audio-enhance';
import { pdfCompress } from './pdf-compress';
import { pdfMerge } from './pdf-merge';
import { pdfSplit } from './pdf-split';
import { pdfRotate } from './pdf-rotate';
import { pdfOrganise } from './pdf-organise';
import { pdfToJpg } from './pdf-to-jpg';
import { pdfNumber } from './pdf-number';
import { pdfWatermark } from './pdf-watermark';
import { pdfLock } from './pdf-lock';
import { pdfUnlock } from './pdf-unlock';
import { pdfToText } from './pdf-to-text';
import { imageJoin } from './image-join';
import { jpgToPdf } from './jpg-to-pdf';
import { formreadyPhotoSize } from './formready-photo-size';
import { formreadySignature } from './formready-signature';
import { formreadyExactKb } from './formready-exact-kb';
import { formreadyPdfSize } from './formready-pdf-size';
import { formreadyImagesToPdf } from './formready-images-to-pdf';
import { formreadyChecker } from './formready-checker';
import { imageEnlarge } from './image-enlarge';
import { imageBackground } from './image-background';
import { formreadyBackground } from './formready-background';
import { formreadyNameDate } from './formready-name-date';
import { formreadyPassport } from './formready-passport';
import { formreadyScan } from './formready-scan';

/** Order here is the order shown in menus and hub pages. */
export const definitions: ToolDefinition[] = [
  imageCompress,
  imageResize,
  imageBackground,
  imageCrop,
  imageConvert,
  imageJoin,
  imageEnlarge,
  imageBulkConvert,
  videoToMp3,
  videoCompress,
  videoTrim,
  videoConvert,
  videoResize,
  videoSpeed,
  videoToGif,
  audioTrim,
  audioConvert,
  audioCompress,
  audioSpeed,
  audioDenoise,
  audioEnhance,
  pdfCompress,
  pdfMerge,
  pdfSplit,
  pdfOrganise,
  pdfRotate,
  pdfToJpg,
  jpgToPdf,
  pdfNumber,
  pdfWatermark,
  pdfLock,
  pdfUnlock,
  pdfToText,
  formreadyPhotoSize,
  formreadySignature,
  formreadyPassport,
  formreadyNameDate,
  formreadyBackground,
  formreadyExactKb,
  formreadyPdfSize,
  formreadyScan,
  formreadyImagesToPdf,
  formreadyChecker,
];
