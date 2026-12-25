'use client';

import type { ComponentProps } from 'react';

/** A native popover, so the browser handles opening, Escape and clicks outside. */
export function MenuPanel(props: ComponentProps<'div'>) {
  return (
    <div
      popover="auto"
      // The header stays when the page changes, so a followed link has to close it.
      onClick={({ target, currentTarget }) => {
        if (target instanceof Element && target.closest('a')) currentTarget.hidePopover();
      }}
      {...props}
    />
  );
}
