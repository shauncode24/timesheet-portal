import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '../hooks/useToast.js';

// Every failed query or mutation raises a toast; pages still render their own error state.
export default function QueryProvider({ children }) {
  const { showToast } = useToast();
  const [queryClient] = useState(() => {
    const onError = (error) => showToast(error.message);
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
    });
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
