import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Thirteen ERP & POS',
    short_name: 'Thirteen',
    description: 'Orders, stock and dues for Thirteen Cleaning Solutions',
    start_url: '/salesman',
    display: 'standalone',
    background_color: '#061317',
    theme_color: '#0f766e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
