import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";
import { queryClient } from "../../app/providers";
import { AnswerHistory } from "./answer-history";
import { QuestionComposer } from "./question-composer";

export function AskPage() {
  const history = useQuery({ queryKey: ["ask", "history"], queryFn: api.answers });
  return (
    <div className="ask-page">
      <QuestionComposer
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ["ask", "history"] })}
      />
      {history.isPending ? (
        <Skeleton rows={5} label="Loading saved analysis" />
      ) : history.isError ? (
        <ErrorState
          title="Saved analysis could not be loaded"
          retry={() => void history.refetch()}
        />
      ) : (
        <AnswerHistory answers={history.data.data} />
      )}
    </div>
  );
}
