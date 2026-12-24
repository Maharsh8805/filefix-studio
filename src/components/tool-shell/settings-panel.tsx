import type { Field, SettingValue } from '@/tools/runtime/types';

type Settings = Record<string, SettingValue>;
type Props = {
  fields: Field<Settings>[];
  settings: Settings;
  errors: Record<string, string>;
  onChange: (changes: Settings) => void;
};

export const INPUT_CLASS =
  'bg-background h-11 w-full rounded-lg border px-3 text-base aria-invalid:border-red-600';

export function SettingsPanel({ fields, settings, errors, onChange }: Props) {
  const shown = fields.filter((field) => field.when?.(settings) ?? true);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {shown.map((field) => (
        <SettingControl
          key={field.key}
          field={field}
          value={settings[field.key] ?? null}
          error={errors[field.key]}
          onChange={(value) => onChange({ [field.key]: value })}
        />
      ))}
    </div>
  );
}

function SettingControl({
  field,
  value,
  error,
  onChange,
}: {
  field: Field<Settings>;
  value: SettingValue;
  error?: string;
  onChange: (value: SettingValue) => void;
}) {
  const id = `setting-${field.key}`;
  const describedBy =
    [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const shared = { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined };

  return (
    <div>
      {field.control === 'toggle' ? (
        <label htmlFor={id} className="flex min-h-11 items-center gap-3 font-medium">
          <input
            {...shared}
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
            className="size-5 accent-primary"
          />
          {field.label}
        </label>
      ) : (
        <label htmlFor={id} className="mb-1.5 block font-medium">
          {field.label}
          {field.control === 'range' && `: ${String(value)}`}
          {field.control === 'number' && field.unit && ` (${field.unit})`}
          {field.control === 'number' && field.optional && (
            <span className="font-normal text-muted-foreground"> (optional)</span>
          )}
        </label>
      )}

      {field.control === 'number' && (
        <input
          {...shared}
          type="number"
          inputMode="decimal"
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={typeof value === 'number' ? value : ''}
          onChange={(event) =>
            onChange(event.target.value === '' ? null : event.target.valueAsNumber)
          }
          className={INPUT_CLASS}
        />
      )}
      {field.control === 'text' && (
        <input
          {...shared}
          type="text"
          autoComplete="off"
          value={String(value ?? '')}
          onChange={(event) => onChange(event.target.value)}
          className={INPUT_CLASS}
        />
      )}
      {field.control === 'color' && (
        <input
          {...shared}
          type="color"
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full cursor-pointer rounded-lg border bg-background p-1"
        />
      )}
      {field.control === 'range' && (
        <input
          {...shared}
          type="range"
          min={field.min}
          max={field.max}
          value={Number(value)}
          onChange={(event) => onChange(event.target.valueAsNumber)}
          className="h-11 w-full accent-primary"
        />
      )}
      {field.control === 'select' && (
        <select
          {...shared}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          className={INPUT_CLASS}
        >
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {field.hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
