import type { NextConfig } from 'next';

// الواجهة البرمجية وقاعدة البيانات على Cloudflare (Worker + D1). انظر backend/
const API = process.env.API_URL || 'https://sifr-albarqaa.altamohlab00200-147.workers.dev';

const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API}/api/:path*` }];
  },
  async redirects() {
    return [{ source: '/p/:id', destination: '/poem/:id', permanent: true }];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

export default config;
