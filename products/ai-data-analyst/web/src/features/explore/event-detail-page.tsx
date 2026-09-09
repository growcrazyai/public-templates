import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";

const date = new Intl.DateTimeFormat("en", {
  dateStyle: "full",
  timeStyle: "long",
  timeZone: "UTC",
});

export function EventDetailPage({ eventId }: { eventId: string }) {
  const query = useQuery({ queryKey: ["events", eventId], queryFn: () => api.event(eventId) });
  if (query.isPending) return <Skeleton rows={5} label="Loading event detail" />;
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />;
  const event = query.data.data;
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <a className="back-link" href="/explore">
            ← Event explorer
          </a>
          <p className="eyebrow">Accepted event</p>
          <h1>{event.name}</h1>
        </div>
        <span className="record-id">{event.externalId}</span>
      </header>
      <section className="detail-panel">
        <dl>
          <div>
            <dt>Category</dt>
            <dd>{event.category}</dd>
          </div>
          <div>
            <dt>Region</dt>
            <dd>{event.region}</dd>
          </div>
          <div>
            <dt>Measured value</dt>
            <dd>{event.value.toLocaleString()} units</dd>
          </div>
          <div>
            <dt>Occurred</dt>
            <dd>
              <time dateTime={event.occurredAt}>{date.format(new Date(event.occurredAt))} UTC</time>
            </dd>
          </div>
          <div>
            <dt>Internal record</dt>
            <dd>
              <code>{event.id}</code>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
