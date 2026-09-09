import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 300_000,
      refetchOnWindowFocus: false,
      retry: 1,
      placeholderData: (previous: unknown) => previous,
    },
    mutations: { retry: 0 },
  },
});

queryClient.setQueryDefaults(["aggregates"], { staleTime: 5 * 60_000, gcTime: 15 * 60_000 });
queryClient.setQueryDefaults(["events"], { staleTime: 20_000, gcTime: 5 * 60_000 });
queryClient.setQueryDefaults(["runs"], { staleTime: 10_000, gcTime: 5 * 60_000 });
queryClient.setQueryDefaults(["budgets"], { staleTime: 30_000, gcTime: 5 * 60_000 });
queryClient.setQueryDefaults(["forecast"], { staleTime: 5 * 60_000, gcTime: 15 * 60_000 });
queryClient.setQueryDefaults(["reports"], { staleTime: 60_000, gcTime: 10 * 60_000 });
queryClient.setQueryDefaults(["transactions"], { staleTime: 20_000, gcTime: 5 * 60_000 });

export function AppProviders({ children }: PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
