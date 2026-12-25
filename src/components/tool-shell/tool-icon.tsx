import {
  ArrowLeftRight,
  BadgeCheck,
  BellRing,
  BookUser,
  CalendarDays,
  Columns2,
  Combine,
  Contrast,
  Crop,
  Eraser,
  FileDown,
  FileImage,
  FileText,
  Files,
  Film,
  Gauge,
  Hash,
  Images,
  Layers,
  Lock,
  LockOpen,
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
  Stamp,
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
  'image-join': Columns2,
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
  'pdf-number': Hash,
  'pdf-watermark': Stamp,
  'pdf-lock': Lock,
  'pdf-unlock': LockOpen,
  'pdf-to-text': FileText,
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

export function ToolGlyph({ id, className }: { id: string; className: string }) {
  const Icon = ICONS[id] ?? Files;
  return <Icon aria-hidden strokeWidth={2.4} className={className} />;
}

export function ToolIcon({ tool }: { tool: ToolDefinition }) {
  return (
    <span
      data-kind={kindOf(tool)}
      className="inline-flex size-13 shrink-0 items-center justify-center dab"
    >
      <ToolGlyph id={tool.id} className="size-6" />
    </span>
  );
}
