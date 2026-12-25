import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/translate';
import type { Field, SettingValue } from '@/tools/runtime/types';

type Settings = Record<string, SettingValue>;
type Props = {
  fields: Field<Settings>[];
  settings: Settings;
  errors: Record<string, string>;
  onChange: (changes: Settings) => void;
};

export const INPUT_CLASS =
  'bg-paper h-12 w-full rounded-xl border-2 border-input px-3 text-lg aria-invalid:border-red-600';

export function SettingsPanel({ fields, settings, errors, onChange }: Props) {
  const shown = fields.filter((field) => field.when?.(settings) ?? true);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {shown.map((field) => (
        <SettingControl
          key={field.key}
          field={
            field.control === 'select' && typeof field.options === 'function'
              ? { ...field, options: field.options(settings) }
              : field
          }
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
        <label htmlFor={id} className="flex min-h-11 items-center gap-3 font-semibold">
          <input
            {...shared}
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
            className="size-5 accent-primary"
          />
          {t(field.label)}
        </label>
      ) : (
        <label htmlFor={id} className="mb-1.5 block font-semibold">
          {t(field.label)}
          {field.control === 'range' && `: ${String(value)}`}
          {field.control === 'number' && field.unit && ` (${t(field.unit)})`}
          {field.control === 'number' && field.optional && (
            <span className="font-normal text-muted-foreground"> {t('(optional)')}</span>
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
      {field.control === 'password' && (
        <PasswordInput {...shared} value={String(value ?? '')} onChange={onChange} />
      )}
      {field.control === 'color' && (
        <input
          {...shared}
          type="color"
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full cursor-pointer rounded-xl border-2 border-input bg-paper p-1"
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
          {(field.options as { value: string; label: string }[]).map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
      )}

      {field.hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {t(field.hint)}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-700 dark:text-red-300">
          {t(error)}
        </p>
      )}
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  ...shared
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="flex gap-2">
      <input
        {...shared}
        type={shown ? 'text' : 'password'}
        // Stops browsers offering to save it, or filling in the password of some website.
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
      />
      <Button
        variant="outline"
        aria-pressed={shown}
        aria-label={t('Show password')}
        onClick={() => setShown(!shown)}
        className="h-12"
      >
        {t(shown ? 'Hide' : 'Show')}
      </Button>
    </div>
  );
}
