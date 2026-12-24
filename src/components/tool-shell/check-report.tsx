import { Check as Tick, CircleAlert, Eye, TriangleAlert } from 'lucide-react';
import { t } from '@/lib/translate';
import type { Check } from '@/lib/requirements';

const STATUS = {
  pass: { Icon: Tick, text: 'Pass', colour: 'text-green-800 dark:text-green-300' },
  fail: { Icon: CircleAlert, text: 'Fail', colour: 'text-red-700 dark:text-red-300' },
  warn: { Icon: TriangleAlert, text: 'Risky', colour: 'text-amber-800 dark:text-amber-300' },
  manual: { Icon: Eye, text: 'You check', colour: 'text-muted-foreground' },
};

/** Compares a file with what a form asks for, one requirement per row. */
export function CheckReport({ checks }: { checks: Check[] }) {
  return (
    <table className="w-full max-w-2xl text-left text-sm">
      <caption className="sr-only">{t('Requirements')}</caption>
      <thead className="text-muted-foreground">
        <tr>
          <th className="py-2 pr-3 font-medium">{t('Check')}</th>
          <th className="py-2 pr-3 font-medium">{t('Your file')}</th>
          <th className="py-2 pr-3 font-medium">{t('Required')}</th>
          <th className="hidden py-2 font-medium sm:table-cell">{t('Result')}</th>
        </tr>
      </thead>
      <tbody className="divide-y border-y">
        {checks.map(({ label, found, wanted, status, note }) => {
          const { Icon, text, colour } = STATUS[status];
          const result = (
            <span className={`flex items-center gap-1.5 font-semibold ${colour}`}>
              <Icon aria-hidden className="size-4 shrink-0" /> {t(text)}
            </span>
          );
          return (
            <tr key={label} className="align-top">
              <th scope="row" className="py-2.5 pr-3 font-semibold">
                {t(label)}
                {/* Four columns don't fit on a narrow phone. */}
                <span className="mt-1 block sm:hidden">{result}</span>
              </th>
              <td className="py-2.5 pr-3">
                {t(found)}
                {note && <span className="mt-1 block text-muted-foreground">{t(note)}</span>}
              </td>
              <td className="py-2.5 pr-3">{t(wanted)}</td>
              <td className="hidden py-2.5 sm:table-cell">{result}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
