import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo } from "react";
import { EmptyState } from "../../components/states/empty-state";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";
import { EventTable } from "./event-table";
import { FilterBar, type ExploreSearch } from "./filter-bar";

function apiSearch(search: string, cursor: string | null) {
  const input = new URLSearchParams(search);
  const output = new URLSearchParams();
  for (const name of ["start", "end", "category", "account", "sort"] as const) {
    const value = input.get(name);
    if (value) output.set(name, value);
  }
  output.set("limit", "50");
  if (cursor) output.set("cursor", cursor);
  return `?${output}`;
}

export function ExplorePage() {
  const routeSearch = useSearch({ from: "/explore" });
  const navigate = useNavigate({ from: "/explore" });
  const search = useMemo(() => {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(routeSearch)) if (value) params.set(name, value);
    return params.size ? `?${params}` : "";
  }, [routeSearch]);
  const query = useInfiniteQuery({
    queryKey: ["transactions", search],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api.transactions(apiSearch(search, pageParam)),
    getNextPageParam: (page) => page.pageInfo.nextCursor ?? undefined,
    staleTime: 20_000,
  });
  const events = useMemo(() => query.data?.pages.flatMap((page) => page.data) ?? [], [query.data]);
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <p className="eyebrow">Explorer</p>
          <h1>Trace the posted actuals.</h1>
        </div>
        <p>Month, category, account, signed amount, and stable keyset pages in one virtualized ledger.</p>
      </header>
      <FilterBar
        key={search}
        initial={routeSearch}
        onApply={(next: ExploreSearch) => void navigate({ search: next })}
      />
      {query.isPending ? (
        <Skeleton rows={9} label="Loading transactions" />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : events.length === 0 ? (
        <EmptyState filtered={search.length > 0} />
      ) : (
        <EventTable
          events={events}
          hasMore={Boolean(query.hasNextPage)}
          onLoadMore={() => void query.fetchNextPage()}
        />
      )}
      {query.isFetching && !query.isPending && (
        <p className="refreshing">
          <span /> Existing transaction rows remain visible while the query refreshes.
        </p>
      )}
    </div>
  );
}
