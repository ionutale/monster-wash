/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vite';
import { withPwa } from '@vite-pwa/sveltekit';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
  plugins: [
    withPwa(
      {
        paths: { relative: false },
        adapter: adapter({
          pages: 'build',
          assets: 'build',
          fallback: 'index.html',
          precompress: false,
          strict: true
        })
      },
      {
        registerType: 'autoUpdate',
        injectRegister: null,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        kit: {
          adapterFallback: 'index.html',
          spa: { fallbackMapping: '/' }
        },
        manifest: {
          name: 'Monster Wash',
          short_name: 'MonsterWash',
          description: 'Wash Grumble, Spark, Siren, Bumble, Scoop, Patch, Sarge and Rubble at the monster car wash',
          theme_color: '#0B1230',
          background_color: '#0B1230',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
          ]
        },
        generateSW: {
          globPatterns: [
            'client/**/*.{js,css,html,ico,png,svg,webp,jpg,jpeg,gif,mp3,wav,ogg,woff,woff2,webmanifest,json,txt}'
          ],
          globIgnores: ['**/.DS_Store', 'server/**', '**/*.map'],
          globStrict: false,
          navigateFallback: '/'
        }
      }
    ),
    // Resolve Svelte's browser build under jsdom and hide testing-library from
    // Vite's dependency pre-bundling. Only active when Vitest is running.
    svelteTesting()
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js']
  }
});
