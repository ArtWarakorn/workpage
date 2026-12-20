import type { MetadataRoute } from 'next';

// ให้เพิ่มลงหน้าจอโฮมแล้วเปิดแบบเต็มจอได้
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/dashboard',
    name: 'Work Page ระบบจัดการงาน',
    short_name: 'Work Page',
    description: 'ตารางเรียนและงานส่งในที่เดียว',
    lang: 'th',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#2d2d2d',
    theme_color: '#232323',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
