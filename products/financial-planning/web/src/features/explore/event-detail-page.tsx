import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";

const date = new Intl.DateTimeFormat("en", {
  dateStyle: "full",
  timeZone: "UTC",
});

export function EventDetailPage({ eventId }: { eventId: string }) {
  const query = useQuery({ queryKey: ["transactions", eventId], queryFn: () => api.transaction(eventId) });
  if (query.isPending) return <Skeleton rows={5} label="Loading transaction detail" />;
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />;
  const transaction = query.data.data;
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <a className="back-link" href="/explore">
            ← Transaction explorer
          </a>
          <p className="eyebrow">Posted transaction</p>
          <h1>{transaction.category}</h1>
        </div>
        <span className="record-id">{transaction.externalId}</span>
      </header>
      <section className="detail-panel">
        <dl>
          <div>
            <dt>Category</dt>
            <dd>{transaction.category}</dd>
          </div>
          <div>
            <dt>Account</dt>
            <dd>{transaction.account}</dd>
          </div>
          <div>
            <dt>Signed amount</dt>
            <dd>{transaction.amount.toLocaleString("en-US", { style: "currency", currency: "USD" })}</dd>
          </div>
          <div>
            <dt>Posted</dt>
            <dd>
              <time dateTime={transaction.date}>{date.format(new Date(transaction.date))} UTC</time>
            </dd>
          </div>
          <div>
            <dt>Internal record</dt>
            <dd>
              <code>{transaction.id}</code>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
