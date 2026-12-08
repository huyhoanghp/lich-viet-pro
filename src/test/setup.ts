// Vitest setup: fake-indexeddb cho môi trường node
import 'fake-indexeddb/auto';
import { vi } from 'vitest';

// Node 18+ đã có crypto.subtle nhưng fake-indexeddb dùng IDB toàn cục — đủ dùng.
// Ổn định timestamp cho test khi cần.
if (typeof globalThis.crypto === 'undefined') {
  throw new Error('globalThis.crypto không khả dụng');
}

// Giảm noise từ Dexie unhandled rejection trong test
process.on('unhandledRejection', (reason) => {
  vi.fail?.(String(reason));
});
