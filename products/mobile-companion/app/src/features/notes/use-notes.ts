import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { AppState, type AppStateStatus } from "react-native";
import {
  createContext,
  createElement,
  type PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  focusManager,
  onlineManager,
  QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";

import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  type Note,
  type NoteInput,
  updateNote,
} from "@/lib/api/client";

const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
type CacheDisposition = "empty" | "eligible" | "expired";
let restoredCache: CacheDisposition = "empty";
let optimisticWrites = 0;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, gcTime: CACHE_MAX_AGE, retry: 1, refetchOnReconnect: true },
    mutations: { retry: 0 },
  },
});

const basePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "POCKETDESK_QUERY_CACHE_V1",
  throttleTime: 1_000,
});

const observedPersister = {
  ...basePersister,
  async persistClient(client: Parameters<typeof basePersister.persistClient>[0]) {
    if (optimisticWrites === 0) await basePersister.persistClient(client);
  },
  async restoreClient() {
    const persisted = await basePersister.restoreClient();
    restoredCache = !persisted
      ? "empty"
      : Date.now() - persisted.timestamp > CACHE_MAX_AGE
        ? "expired"
        : "eligible";
    return persisted;
  },
};

const CacheContext = createContext<CacheDisposition>("empty");

export function NotesDataProvider({ children }: PropsWithChildren) {
  const [cacheDisposition, setCacheDisposition] = useState<CacheDisposition>("empty");

  useEffect(() => {
    const removeNetwork = NetInfo.addEventListener((state) => {
      onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    });
    const onAppState = (state: AppStateStatus) => focusManager.setFocused(state === "active");
    const subscription = AppState.addEventListener("change", onAppState);
    return () => {
      removeNetwork();
      subscription.remove();
    };
  }, []);

  return createElement(
    PersistQueryClientProvider,
    {
      client: queryClient,
      onSuccess: () => setCacheDisposition(restoredCache),
      persistOptions: {
        persister: observedPersister,
        maxAge: CACHE_MAX_AGE,
        buster: "pocketdesk-api-contract-v1",
        dehydrateOptions: {
          shouldDehydrateMutation: () => false,
          shouldDehydrateQuery: (query) =>
            optimisticWrites === 0 &&
            query.state.status === "success" &&
            query.queryKey[0] === "notes",
        },
      },
    },
    createElement(CacheContext.Provider, { value: cacheDisposition }, children),
  );
}

export function useCacheDisposition() {
  return useContext(CacheContext);
}

export function useNotes(search: string) {
  return useInfiniteQuery({
    queryKey: ["notes", search],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => listNotes({ page: pageParam, q: search }, signal),
    getNextPageParam: (page) => (page.pageInfo.hasNext ? page.pageInfo.page + 1 : undefined),
  });
}

export function useItemSummary() {
  return useQuery({
    queryKey: ["notes", "summary"],
    queryFn: async ({ signal }) => {
      const items: Note[] = [];
      let page = 1;
      while (true) {
        const result = await listNotes({ page, q: "", sort: "updated-desc" }, signal);
        items.push(...result.data);
        if (!result.pageInfo.hasNext) return summarizeItems(items);
        page += 1;
      }
    },
  });
}

export function summarizeItems(items: Note[]) {
  return {
    items,
    recent: items.slice(0, 3),
    counts: {
      todo: items.filter((item) => item.status === "todo").length,
      inProgress: items.filter((item) => item.status === "in-progress").length,
      done: items.filter((item) => item.status === "done").length,
    },
  };
}

export function useNote(id: string) {
  return useQuery({
    queryKey: ["notes", "detail", id],
    queryFn: ({ signal }) => getNote(id, signal),
    enabled: /^[a-f0-9]{24}$/.test(id),
  });
}

export function useCreateNote() {
  const client = useQueryClient();
  const signal = useUnmountSignal();
  return useMutation({
    mutationFn: (input: NoteInput) => requireOnline().then(() => createNote(input, signal)),
    onSuccess: ({ data }) => client.setQueryData(["notes", "detail", data.id], { data }),
    onSettled: () => client.invalidateQueries({ queryKey: ["notes"] }),
  });
}

export function useUpdateNote(note: Note) {
  const client = useQueryClient();
  const signal = useUnmountSignal();
  return useMutation({
    mutationFn: (input: NoteInput) => requireOnline().then(() => updateNote(note, input, signal)),
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey: ["notes"] });
      const previous = client.getQueriesData({ queryKey: ["notes"] });
      optimisticWrites += 1;
      client.setQueriesData({ queryKey: ["notes"] }, (current: unknown) =>
        replaceOptimistic(current, note.id, input),
      );
      return { previous };
    },
    onError: (_error, _input, context) =>
      context?.previous.forEach(([key, data]) => client.setQueryData(key, data)),
    onSuccess: ({ data }) => client.setQueryData(["notes", "detail", note.id], { data }),
    onSettled: () => settleOptimistic(client),
  });
}

export function useDeleteNote(note: Note) {
  const client = useQueryClient();
  const signal = useUnmountSignal();
  return useMutation({
    mutationFn: () => requireOnline().then(() => deleteNote(note.id, signal)),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: ["notes"] });
      const previous = client.getQueriesData({ queryKey: ["notes"] });
      optimisticWrites += 1;
      client.setQueriesData({ queryKey: ["notes"] }, (current: unknown) =>
        removeOptimistic(current, note.id),
      );
      return { previous };
    },
    onError: (_error, _input, context) =>
      context?.previous.forEach(([key, data]) => client.setQueryData(key, data)),
    onSuccess: () => client.removeQueries({ queryKey: ["notes", "detail", note.id] }),
    onSettled: () => settleOptimistic(client),
  });
}

type InfiniteNotes = { pages: { data: Note[]; pageInfo: unknown }[]; pageParams: unknown[] };
function mapPages(current: unknown, update: (notes: Note[]) => Note[]): unknown {
  if (!current || typeof current !== "object" || !("pages" in current)) return current;
  const typed = current as InfiniteNotes;
  return { ...typed, pages: typed.pages.map((page) => ({ ...page, data: update(page.data) })) };
}
function replaceOptimistic(current: unknown, id: string, input: NoteInput) {
  return mapPages(current, (notes) =>
    notes.map((note) => (note.id === id ? { ...note, ...input } : note)),
  );
}
function removeOptimistic(current: unknown, id: string) {
  return mapPages(current, (notes) => notes.filter((note) => note.id !== id));
}

async function requireOnline() {
  if (onlineManager.isOnline() === false) {
    const { ApiError } = await import("@/lib/api/client");
    throw new ApiError(0, "OFFLINE", "Reconnect before saving changes.");
  }
}

function useUnmountSignal() {
  const [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);
  return controller.signal;
}

async function settleOptimistic(client: QueryClient) {
  try {
    await client.invalidateQueries({ queryKey: ["notes"] });
  } finally {
    optimisticWrites = Math.max(0, optimisticWrites - 1);
    if (optimisticWrites === 0) {
      await client.invalidateQueries({ queryKey: ["notes"], refetchType: "none" });
    }
  }
}
