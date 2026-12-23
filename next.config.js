/** @type {import('next').NextConfig} */
const appVersion = process.env.VERCEL_GIT_COMMIT_SHA || 'dev';

const nextConfig = {
  reactStrictMode: true,
  env: {
    // SHA du commit, figé dans la page au moment du build.
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  images: {
    // Formats optimisés - WebP et AVIF (encore plus compact)
    formats: ['image/webp', 'image/avif'],

    // Tailles d'appareils pour responsive
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],

    // Tailles d'images pour srcset
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],

    // Photos des albums « Mes univers » ajoutées depuis l'admin
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        pathname: `/v0/b/${process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET}/o/**`,
      },
    ],
  },
};

module.exports = nextConfig;
