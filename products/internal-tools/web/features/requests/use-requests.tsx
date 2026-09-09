"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { useToast } from "@/components/ui/toast";
import { api, type CreateRequestInput, type RequestsPage, type TransitionRequestInput } from "@/lib/api/client";

import { RequestForm } from "./request-form";
import { RequestFilters, RequestTable, type RequestsQuery } from "./request-table";

export function RequestsController({ initialData, query, approval = false }: { initialData: RequestsPage; query: RequestsQuery; approval?: boolean }) {
  const result = useQuery({ queryKey: ["requests", query], queryFn: ({ signal }) => api.listRequests(query, signal), initialData });
  return <div className="space-y-5">
    <RequestFilters compact={approval} query={query} />
    {result.isFetching && !result.isPending ? <p aria-live="polite" className="text-sm text-muted-foreground">Refreshing requests</p> : null}
    {result.isPending ? <PageSkeleton /> : result.isError ? <ErrorState retry={() => void result.refetch()} /> : result.data.data.length === 0 ? <EmptyState filtered={Boolean(query.q || query.status || query.type)} /> : <RequestTable basePath={approval ? "/approvals" : "/requests"} pageInfo={result.data.pageInfo} query={query} requests={result.data.data} />}
  </div>;
}

export function useTransitionRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TransitionRequestInput) => api.transitionRequest(id, input),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["requests"] }),
      queryClient.invalidateQueries({ queryKey: ["request", id] }),
    ]),
  });
}

export function CreateRequestForm() {
  const mutation = useMutation({ mutationFn: (input: CreateRequestInput) => api.createRequest(input) });
  const router = useRouter();
  const toast = useToast();
  return <RequestForm save={({ amount, ...values }) => mutation.mutateAsync({ ...values, ...(amount === undefined ? {} : { amount }) })} onSaved={() => {
    toast({ title: "Draft created", description: "The request is ready to review and submit." });
    router.push("/requests");
    router.refresh();
  }} />;
}
