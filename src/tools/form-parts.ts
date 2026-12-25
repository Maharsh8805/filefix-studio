import { visibleTools } from './registry';
import type { ToolDefinition } from './types';

const PHOTO = [
  'formready-photo-size',
  'formready-passport',
  'formready-name-date',
  'formready-background',
  'formready-exact-kb',
];

export type FormPart = {
  id: 'photo' | 'signature' | 'documents' | 'check';
  title: string;
  /** Shorter, for menus. */
  label: string;
  tools: ToolDefinition[];
};

/** The FormReady tools by the part of an application they are for, in the order forms ask. */
export function formParts(tools: readonly ToolDefinition[] = visibleTools): FormPart[] {
  const own = tools.filter((tool) => tool.category === 'formready');
  const pick = (ids: string[]) => ids.flatMap((id) => own.find((tool) => tool.id === id) ?? []);
  const photo = pick(PHOTO);
  const signature = pick(['formready-signature']);
  const check = pick(['formready-checker']);
  // Anything new belongs with the documents until it is given a place.
  const documents = own.filter((tool) => ![...photo, ...signature, ...check].includes(tool));
  return [
    { id: 'photo', title: 'Your photo', label: 'Photo', tools: photo },
    { id: 'signature', title: 'Your signature', label: 'Signature', tools: signature },
    {
      id: 'documents',
      title: 'Certificates and other papers',
      label: 'Documents',
      tools: documents,
    },
    { id: 'check', title: 'Before you submit', label: 'Checker', tools: check },
  ];
}
