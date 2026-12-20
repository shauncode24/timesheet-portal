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
      defaultOptions: {
        queries: {
          // A 4xx answer will not change on a second try.
          retry: (count, error) => count < 1 && !(error.status >= 400 && error.status < 500),
          refetchOnWindowFocus: false,
        },
      },
    });
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
