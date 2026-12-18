import type { NextConfig } from 'next';

const isProduction = process.env.NODE_ENV === 'production';

// Content-Security-Policy ตั้งใน proxy.ts (หน้าเว็บ) และ lib/http.ts (API)
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  ...(isProduction ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ['192.168.1.37', '10.0.2.15'],
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    // browser ต้องได้ service worker ตัวล่าสุดเสมอ
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
  ],
};

export default nextConfig;
