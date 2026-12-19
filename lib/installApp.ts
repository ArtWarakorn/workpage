import { useSyncExternalStore } from 'react';

/** ios: ติดตั้งได้จากเมนูแชร์, ios-in-app: เปิดในแอปอื่น (เช่น LINE) ต้องย้ายไป Safari ก่อน, none: ไม่ต้องแสดงวิธีติดตั้ง */
export type InstallTarget = 'ios' | 'ios-in-app' | 'none';

const IN_APP = /Line\/|FBAN|FBAV|Instagram|musical_ly|BytedanceWebview/i;

function getInstallTarget(): InstallTarget {
  const { userAgent, maxTouchPoints } = navigator;
  // iPad รุ่นใหม่แจ้งตัวเองเป็น Macintosh แต่ Mac จริงไม่มีจอสัมผัส
  const isIos = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  // เปิดจากไอคอนบนหน้าจอโฮมอยู่แล้ว
  if (!isIos || window.matchMedia('(display-mode: standalone)').matches) return 'none';
  // browser ในแอปอื่นไม่มีคำว่า Safari/ ต่างจาก Safari และ Chrome
  return IN_APP.test(userAgent) || !/Safari\//.test(userAgent) ? 'ios-in-app' : 'ios';
}

// ค่าไม่เปลี่ยนระหว่างเปิดหน้า จึงไม่มีอะไรให้ติดตาม
const subscribe = () => () => {};

/** ตอน render บน server ยังไม่รู้ว่าเป็นเครื่องอะไร จึงเริ่มที่ none */
export const useInstallTarget = () => useSyncExternalStore(subscribe, getInstallTarget, () => 'none' as const);
