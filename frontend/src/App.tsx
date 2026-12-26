import { RouterProvider } from 'react-router';
import { QueryClient, onlineManager} from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { get, set, del } from 'idb-keyval';
import router from './routes/Router';
import './css/globals.css';

// Paksa TanStack Query langsung mendeteksi mode Offline Chrome DevTools
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => onlineManager.setOnline(true));
  window.addEventListener('offline', () => onlineManager.setOnline(false));
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      gcTime: 1000 * 60 * 60 * 24, // Simpan cache 24 jam untuk mode offline
      retry: 1,
    },
    mutations: {
      networkMode: 'online', // Jika offline, langsung pause (jangan tembak jaringan)
      retry: 3,              // Jika mendadak putus saat in-flight, otomatis pause & retry
    },
  },
});

const idbPersister = createAsyncStoragePersister({
  storage: {
    getItem: async (key) => (await get(key)) ?? null,
    setItem: async (key, value) => await set(key, value),
    removeItem: async (key) => await del(key),
  },
});

function App() {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: idbPersister }}
      onSuccess={() => {
        // Otomatis jalankan ulang antrean mutasi yang tertunda setelah reload/online
        queryClient.resumePausedMutations();
      }}
    >
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  );
}

export default App;