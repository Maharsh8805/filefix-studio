import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContinueToFormReady } from '@/components/layout/continue-to-formready';
import { ModeToggle } from '@/components/layout/mode-toggle';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { STORAGE_KEYS, readStorage, writeStorage } from '@/lib/storage';

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.classList.remove('dark');
});

describe('ModeToggle', () => {
  it('marks the current mode and remembers the chosen one', async () => {
    render(<ModeToggle mode="filefix" />);
    const formready = screen.getByRole('link', { name: 'FormReady' });
    expect(screen.getByRole('link', { name: 'FileFix Studio' })).toHaveAttribute('aria-current');
    expect(formready).not.toHaveAttribute('aria-current');
    expect(formready).toHaveAttribute('href', '/formready');
    formready.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(formready);
    expect(readStorage(STORAGE_KEYS.lastMode)).toBe('formready');
  });
});

describe('ContinueToFormReady', () => {
  it('greets returning FormReady visitors', () => {
    const { unmount } = render(<ContinueToFormReady />);
    expect(screen.getByRole('link')).toHaveTextContent('Files for a form?');
    unmount();
    writeStorage(STORAGE_KEYS.lastMode, 'formready');
    render(<ContinueToFormReady />);
    expect(screen.getByRole('link', { name: /Continue to FormReady/ })).toHaveAttribute(
      'href',
      '/formready',
    );
  });
});

describe('ThemeToggle', () => {
  it('switches and saves the theme', async () => {
    render(<ThemeToggle>icon</ThemeToggle>);
    await userEvent.click(screen.getByRole('button'));
    expect(document.documentElement).toHaveClass('dark');
    expect(readStorage(STORAGE_KEYS.theme)).toBe('dark');
  });
});

describe('storage helpers', () => {
  it('survive a browser that blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readStorage('x')).toBeNull();
    expect(() => writeStorage('x', 'y')).not.toThrow();
  });
});
