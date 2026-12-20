import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vitejs.dev/config/
export default defineConfig({
  test: {
    pool: 'vmThreads',
  },
  server: {
    host: true, // or use '0.0.0.0'
    port: 5173,
    watch: {
      usePolling: true,
    },
    // allowedHosts: ['8c19919a8d01.ngrok-free.app']
  },
  plugins: [
    react(),
    visualizer({
      filename: 'bundle-analysis.html',
      open: false,
      gzipSize: true,
      brotliSize: true,
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks - split large dependencies
          'vendor-react': ['react', 'react-dom'],
          'vendor-router': ['react-router-dom'],
          'vendor-query': ['@tanstack/react-query'],
          'vendor-motion': ['framer-motion'],
          'vendor-charts': ['recharts'],
          'vendor-icons': ['lucide-react', 'react-icons'],
          'vendor-utils': ['html2canvas', 'html-to-image', 'sweetalert2', 'animejs', 'socket.io-client', 'qrcode.react'],
          'vendor-clerk': ['@clerk/clerk-react'],
        },
        // Ensure content hashes in filenames for cache busting
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    // Increase chunk size warning limit since we're managing it manually
    chunkSizeWarningLimit: 800,
    // Enable source maps for debugging (disable in production if needed)
    sourcemap: true,
  },
})
