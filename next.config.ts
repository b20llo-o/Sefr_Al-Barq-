import type { NextConfig } from 'next';

// يُبنى الموقع صفحاتٍ ثابتة (out/) يخدمها Cloudflare Worker مع الواجهة البرمجية. انظر wrangler.jsonc
// في التطوير المحلي تُمرَّر طلبات /api/* إلى الـWorker المحلي (API_URL).
const dev = process.env.NODE_ENV === 'development';
const API = process.env.API_URL || 'http://127.0.0.1:8787';

const config: NextConfig = {
  output: dev ? undefined : 'export',
  poweredByHeader: false,
  ...(dev && {
    async rewrites() {
      return [{ source: '/api/:path*', destination: `${API}/api/:path*` }];
    },
  }),
};

export default config;
