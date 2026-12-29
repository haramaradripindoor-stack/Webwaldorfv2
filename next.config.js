/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    outputFileTracingExcludes: {
      '/api/admin/media': ['./public/**'],
    },
    outputFileTracingIncludes: {
      '/api/admin/health': ['./DESIGN.md', './.agents/AGENTS.md'],
      '/api/admin/whatsapp-kit': ['./whatsapp-service/server.js', './whatsapp-service/package.json'],
    },
  },
  images: {
    loader: 'custom',
    loaderFile: './supabase-image-loader.js',
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/recursos-waldorf-chile',
        destination: '/recursos',
        permanent: true,
      },
      {
        source: '/postula',
        destination: '/admision',
        permanent: true,
      },
      {
        source: '/arriendo-de-salon',
        destination: '/arriendo-salon',
        permanent: true,
      },
      {
        source: '/pedagogia-waldorf',
        destination: '/#pedagogia',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/colegio-waldorf-:ciudad',
        destination: '/ciudades/:ciudad',
      },
    ]
  },
  async headers() {
    return [
      {
        // Seguridad para todas las rutas
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        // No indexar videos de fondo para resolver reportes de Google Search Console
        source: '/(.*)\\.mp4$',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex',
          },
        ],
      },
      {
        // Cache de largo plazo para assets estáticos (_next/static)
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache moderado para imágenes públicas
        source: '/imagenes-web/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        // Cache largo para assets (logos, videos, libros, 3D)
        source: '/assets/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=2592000',
          },
        ],
      },
      {
        // Cache largo para audio y branding estático
        source: '/(audio|brand)/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=2592000',
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
