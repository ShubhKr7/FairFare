import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import router from './App.jsx'
import './index.css'
import { RouterProvider } from 'react-router-dom'
import devToolsBlocker from './utils/devToolsBlocker'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AppLockGate from './components/AppLockGate'

// Initialize dev tools blocker (only runs in production)
devToolsBlocker.init();

// Create QueryClient with sensible defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000, // 30 seconds
      gcTime: 5 * 60 * 1000, // 5 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppLockGate>
        <RouterProvider router={router} />
      </AppLockGate>
    </QueryClientProvider>
  </StrictMode>,
)

// main.jsx
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/firebase-messaging-sw.js", { updateViaCache: "none" })
    .then((registration) => {
      console.log("Service Worker registered with scope:", registration.scope);
      registration.update();
    })
    .catch((error) => {
      console.error("Service Worker registration failed:", error);
    });
}


