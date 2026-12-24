type Scope = { ArrayBuffer: ArrayBufferConstructor };
type GrowableOptions = { maxByteLength?: number } | undefined;

const LARGEST = 2 ** 30;

/**
 * Mediabunny writes each file into a buffer that can grow to 4 GB, and uses two for an MP4. Other browsers
 * take memory only as the buffer grows, but Firefox on Windows sets all of it aside at once, so the tab can
 * crash when memory is short. If such a buffer is refused, Mediabunny uses ordinary ones instead.
 */
export function refuseHugeBuffers(scope: Scope, userAgent: string): void {
  if (!/\bFirefox\//.test(userAgent)) return;
  scope.ArrayBuffer = new Proxy(scope.ArrayBuffer, {
    construct(target, args: [number, GrowableOptions], newTarget) {
      if ((args[1]?.maxByteLength ?? 0) > LARGEST) throw new RangeError('Buffer limit too large');
      return Reflect.construct(target, args, newTarget) as ArrayBuffer;
    },
  });
}
