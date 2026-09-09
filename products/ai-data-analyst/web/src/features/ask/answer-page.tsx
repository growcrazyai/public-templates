import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";
import { AnswerView } from "./answer-view";

export function AnswerPage({ answerId }: { answerId: string }) {
  const answer = useQuery({
    queryKey: ["ask", answerId],
    queryFn: () => api.answer(answerId),
  });
  if (answer.isPending) return <Skeleton rows={7} label="Loading saved answer" />;
  if (answer.isError)
    return (
      <ErrorState
        title="This saved answer could not be loaded"
        retry={() => void answer.refetch()}
      />
    );
  return (
    <div className="page-stack">
      <a className="back-link" href="/ask">
        ← Ask another question
      </a>
      <AnswerView answer={answer.data.data} />
    </div>
  );
}
