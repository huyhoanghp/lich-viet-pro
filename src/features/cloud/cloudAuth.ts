/**
 * Cloud Auth — đăng nhập Google qua Firebase Auth (Phase 5.1, LOG #037).
 * Popup tái dùng phiên Google của trình duyệt (1 chạm nếu đã đăng nhập Google).
 * KHÔNG dùng anonymous: uid ẩn danh chết theo máy — mất luôn đích khôi phục,
 * trái mục tiêu "không mất khi hỏng đt". Session do SDK tự lưu (IndexedDB).
 * Không lưu token lên cloud; chỉ đọc uid/email phục vụ hiển thị + rules.
 */

import { getFirebaseRuntime } from './firebase';

export interface CloudAccount {
  uid: string;
  email: string | null;
  name: string | null;
}

interface AuthUserLike {
  uid: string;
  email: string | null;
  displayName: string | null;
}

function toAccount(user: AuthUserLike | null): CloudAccount | null {
  if (!user) return null;
  return { uid: user.uid, email: user.email, name: user.displayName };
}

/**
 * Đợi Firebase Auth khôi phục session từ persistence (sau reload `currentUser`
 * là null cho tới khi SDK restore xong — LOG #040: Cài đặt hiện "Chưa đăng
 * nhập" + danh sách backup trống dù session còn). onAuthStateChanged luôn
 * bắn sự kiện đầu tiên sau khi restore — unsub ngay sau đó.
 */
async function waitForAuthReady(auth: unknown): Promise<AuthUserLike | null> {
  const { onAuthStateChanged } = await import('firebase/auth');
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth as never, (u) => {
      unsub();
      resolve((u as AuthUserLike | null) ?? null);
    });
  });
}

/** User hiện tại (null nếu chưa cấu hình/chưa đăng nhập). Không tự mở popup. */
export async function getCloudAccount(): Promise<CloudAccount | null> {
  try {
    const { auth } = await getFirebaseRuntime();
    const user = await waitForAuthReady(auth);
    return toAccount(user);
  } catch {
    return null; // chưa cấu hình config — coi như chưa đăng nhập
  }
}

/** Đăng nhập Google (popup). Lỗi về error code để UI map thông điệp. */
export async function signInCloud(): Promise<{ ok: boolean; error?: string }> {
  try {
    const { auth } = await getFirebaseRuntime();
    const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth as never, provider);
    return { ok: true };
  } catch (err) {
    const code = err instanceof Error && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'popup_closed' };
    }
    return { ok: false, error: code || 'sign_in_failed' };
  }
}

export async function signOutCloud(): Promise<void> {
  const { auth } = await getFirebaseRuntime();
  const { signOut } = await import('firebase/auth');
  await signOut(auth as never);
  // LOG #067: đăng xuất → tắt RT listeners (trước đây snapshot vẫn ghi dữ liệu tài khoản cũ vào DB)
  const { stopRtSync } = await import('../realtime/rtSync');
  stopRtSync();
}
