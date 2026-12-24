/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // News thumbnails.
      { protocol: 'https', hostname: 'ichef.bbci.co.uk' },
      { protocol: 'https', hostname: 'news.files.bbci.co.uk' },
      { protocol: 'https', hostname: '*.motorsport.com' },
      { protocol: 'https', hostname: 'storage.ghost.io' }, // The Race
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

export default nextConfig;
