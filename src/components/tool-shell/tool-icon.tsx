import {
  ArrowLeftRight,
  BadgeCheck,
  BellRing,
  BookUser,
  CalendarDays,
  Combine,
  Contrast,
  Crop,
  Eraser,
  FileDown,
  FileImage,
  Files,
  Film,
  Gauge,
  Images,
  Layers,
  type LucideIcon,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  PenLine,
  RotateCw,
  Scaling,
  ScanLine,
  Scissors,
  SplitSquareHorizontal,
  Target,
  UserRound,
  Volume2,
} from 'lucide-react';
import { kindOf } from '@/tools/kind';
import type { ToolDefinition } from '@/tools/types';

const ICONS: Record<string, LucideIcon> = {
  'image-compress': Minimize2,
  'image-resize': Scaling,
  'image-crop': Crop,
  'image-convert': ArrowLeftRight,
  'image-bulk-convert': Images,
  'image-background': Eraser,
  'image-enlarge': Maximize2,
  'video-compress': Minimize2,
  'video-trim': Scissors,
  'video-to-mp3': Music,
  'video-to-gif': Film,
  'video-convert': ArrowLeftRight,
  'video-resize': Scaling,
  'video-speed': Gauge,
  'audio-trim': BellRing,
  'audio-convert': ArrowLeftRight,
  'audio-compress': Minimize2,
  'audio-speed': Gauge,
  'audio-denoise': Volume2,
  'audio-enhance': Mic,
  'pdf-compress': FileDown,
  'pdf-merge': Combine,
  'pdf-to-jpg': FileImage,
  'jpg-to-pdf': Images,
  'pdf-split': SplitSquareHorizontal,
  'pdf-rotate': RotateCw,
  'pdf-organise': Layers,
  'formready-photo-size': UserRound,
  'formready-name-date': CalendarDays,
  'formready-signature': PenLine,
  'formready-exact-kb': Target,
  'formready-pdf-size': FileDown,
  'formready-images-to-pdf': Images,
  'formready-checker': BadgeCheck,
  'formready-background': Contrast,
  'formready-passport': BookUser,
  'formready-scan': ScanLine,
};

export function ToolIcon({ tool, small }: { tool: ToolDefinition; small?: boolean }) {
  const Icon = ICONS[tool.id] ?? Files;
  return (
    <span
      data-kind={kindOf(tool)}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-kind-soft text-kind ${small ? 'size-8' : 'size-11'}`}
    >
      <Icon aria-hidden className={small ? 'size-4' : 'size-5'} />
    </span>
  );
}
