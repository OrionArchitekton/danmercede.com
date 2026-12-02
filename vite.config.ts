import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { articleFigureRatios } from './scripts/articleFigureRatios';
import { selfContainedBundle } from './scripts/selfContainedBundle';

export default defineConfig(({ isSsrBuild }) => {
    return {
      // `vite build --ssr entry-server.tsx` is the build-time page render
      // (specs/visible-initial-html-spec.md). It goes to build-ssr/, outside the
      // deployed build/, copies no public/ assets, and bundles its dependencies
      // so the render uses the same React as the client bundle.
      publicDir: isSsrBuild ? false : 'public',
      build: {
        outDir: isSsrBuild ? 'build-ssr' : 'build',
        rollupOptions: isSsrBuild
          ? undefined
          : {
              output: {
                manualChunks(id) {
                  if (
                    id.includes('/node_modules/react/') ||
                    id.includes('/node_modules/react-dom/') ||
                    id.includes('/node_modules/react-router') ||
                    id.includes('/node_modules/scheduler/')
                  ) {
                    return 'vendor-react';
                  }
                  if (id.includes('/node_modules/motion') || id.includes('/node_modules/framer-motion')) {
                    return 'vendor-motion';
                  }
                  if (id.includes('/node_modules/d3-')) {
                    return 'vendor-d3';
                  }
                  if (id.endsWith('/constants.meta.generated.ts')) {
                    return 'meta-index';
                  }
                  if (id.endsWith('/constants.generated.ts')) {
                    return 'corpus-thoughts';
                  }
                  if (id.endsWith('/constants.guides.generated.ts')) {
                    return 'corpus-guides';
                  }
                  if (id.endsWith('/components/WorkShowcasePage.tsx')) {
                    return 'route-works-showcase';
                  }
                  if (id.endsWith('/components/SpeakingView.tsx') || id.endsWith('/speakingData.ts')) {
                    return 'route-speaking';
                  }
                  if (id.endsWith('/components/NotesViews.tsx')) {
                    return 'route-notes';
                  }
                },
              },
            },
      },
      ssr: {
        noExternal: true,
      },
      server: {
        port: 3000,
        host: '0.0.0.0',
        allowedHosts: true,
      },
      // Fails the client build if any chunk imports a module from outside it.
      // The SSR bundle runs in Node at build time and may import Node built-ins.
      plugins: [articleFigureRatios(), react(), tailwindcss(), ...(isSsrBuild ? [] : [selfContainedBundle()])],
      resolve: {
        alias: {
          '@': path.dirname(fileURLToPath(import.meta.url)),
        }
      }
    };
});
