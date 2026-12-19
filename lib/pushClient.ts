import { api } from './api';

export type PushState = 'checking' | 'unsupported' | 'denied' | 'off' | 'rekey' | 'on' | 'unknown';

/** Push ใช้ได้เฉพาะ https หรือ localhost และบน iPhone ต้องเพิ่มลงหน้าจอโฮมก่อน (iOS 16.4 ขึ้นไป) */
export const isPushSupported = () =>
  typeof window !== 'undefined' &&
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

function decodeKey(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

const sameKey = (a: ArrayBuffer | null, b: Uint8Array) =>
  a !== null && a.byteLength === b.byteLength && new Uint8Array(a).every((v, i) => v === b[i]);

const getRegistration = () => navigator.serviceWorker.getRegistration('/');

async function currentSubscription(): Promise<PushSubscription | null> {
  return (await (await getRegistration())?.pushManager.getSubscription()) ?? null;
}

export async function getPushState(publicKey?: string): Promise<PushState> {
  if (!isPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const subscription = await currentSubscription();
  if (!subscription || Notification.permission !== 'granted') return 'off';
  const currentKey = subscription.options.applicationServerKey;
  return publicKey && currentKey && !sameKey(currentKey, decodeKey(publicKey)) ? 'rekey' : 'on';
}

const OWNER_KEY = 'push-owner';

function readOwner(): string | null {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function saveOwner(owner: string | null) {
  try {
    if (owner === null) localStorage.removeItem(OWNER_KEY);
    else localStorage.setItem(OWNER_KEY, owner);
  } catch {}
}

async function bindPush(subscription: PushSubscription): Promise<void> {
  const { owner } = await api<{ owner: string }>('/api/push/subscription', {
    method: 'POST',
    body: subscription.toJSON(),
  });
  saveOwner(owner);
}

/** ส่ง subscription ของเครื่องนี้ให้ server อีกครั้ง (server อาจลบไปตอนเปลี่ยนรหัสผ่าน) */
export async function syncPush(): Promise<void> {
  const subscription = await currentSubscription();
  if (subscription) await bindPush(subscription);
}

async function getBinding(subscription: PushSubscription): Promise<'active' | 'lost' | 'none'> {
  const { active, released, owner } = await api<{ active: boolean; released: boolean; owner: string }>(
    '/api/push/status',
    { method: 'POST', body: { endpoint: subscription.endpoint } },
  );
  if (released) {
    await clearPreviousPush(true);
    return 'none';
  }
  if (active) {
    saveOwner(owner);
    return 'active';
  }
  return readOwner() === owner ? 'lost' : 'none';
}

export async function resumePush(): Promise<boolean> {
  const subscription = await currentSubscription();
  if (!subscription) return false;
  const binding = await getBinding(subscription);
  if (binding === 'lost') await bindPush(subscription);
  return binding !== 'none';
}

export async function checkPush(publicKey: string): Promise<PushState> {
  const state = await getPushState(publicKey);
  if (state === 'on') return (await resumePush()) ? 'on' : 'off';
  if (state !== 'rekey') return state;
  const subscription = await currentSubscription();
  return subscription && (await getBinding(subscription)) !== 'none' ? 'rekey' : 'off';
}

export async function enablePush(publicKey: string): Promise<void> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('ต้องกดอนุญาตการแจ้งเตือนใน browser ก่อน');

  await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
  const registration = await navigator.serviceWorker.ready;
  const key = decodeKey(publicKey);

  let subscription = await registration.pushManager.getSubscription();
  // กุญแจของ server เปลี่ยน: subscription เดิมใช้ส่งไม่ได้แล้ว
  if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
    await api('/api/push/subscription', { method: 'DELETE', body: { endpoint: subscription.endpoint } }).catch(() => {});
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

  try {
    await bindPush(subscription);
  } catch (err) {
    // server ไม่รับ: ไม่เก็บ subscription ค้างไว้ในเครื่อง
    await subscription.unsubscribe();
    throw err;
  }
}

export async function getPushEndpoint(): Promise<string | undefined> {
  if (!isPushSupported()) return undefined;
  return (await currentSubscription())?.endpoint;
}

export async function clearPreviousPush(isOtherAccount: boolean): Promise<void> {
  if (!isPushSupported()) return;
  const registration = await getRegistration();
  if (!registration) return;
  try {
    if (isOtherAccount) await (await registration.pushManager.getSubscription())?.unsubscribe();
  } finally {
    (await registration.getNotifications()).forEach((notification) => notification.close());
  }
}

/** ปิดบนเครื่องนี้ ใช้ทั้งในหน้าตั้งค่าและตอนออกจากระบบ (เครื่องใช้ร่วมกันจะไม่เห็นงานของคนก่อน) */
export async function disablePush(): Promise<void> {
  if (!isPushSupported()) return;
  const subscription = await currentSubscription();
  if (!subscription) return;
  saveOwner(null);
  try {
    await api('/api/push/subscription', { method: 'DELETE', body: { endpoint: subscription.endpoint } });
  } finally {
    await subscription.unsubscribe();
  }
}
