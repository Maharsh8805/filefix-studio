import { ShieldCheck } from 'lucide-react';
import { PRIVACY_LINE } from '@/config/site';

export function PrivacyLine({ text = PRIVACY_LINE }: { text?: string }) {
  return (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
      {text}
    </p>
  );
}
