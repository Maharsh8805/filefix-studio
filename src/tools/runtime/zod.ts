import { z } from 'zod';

// Zod speeds itself up with eval when it can. Our security policy blocks eval, so don't try.
z.config({ jitless: true });

export { z };
