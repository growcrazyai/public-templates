import {
  columnVisibilityFeature,
  createColumnHelper,
  tableFeatures,
  useTable,
  type ColumnVisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Columns3 } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, useState } from "react";
import type { EventRecord } from "../../lib/api/client";

const date = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const value = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const features = tableFeatures({ columnVisibilityFeature });
const columnHelper = createColumnHelper<typeof features, EventRecord>();
const columns = columnHelper.columns([
  columnHelper.accessor("name", { header: "Event" }),
  columnHelper.accessor("category", { header: "Category" }),
  columnHelper.accessor("region", { header: "Region" }),
  columnHelper.accessor("value", {
    header: "Value",
    cell: ({ getValue }) => `${value.format(getValue())} units`,
  }),
  columnHelper.accessor("occurredAt", {
    header: "Occurred",
    cell: ({ getValue }) => date.format(new Date(getValue())),
  }),
  columnHelper.accessor("externalId", { header: "Source ID" }),
]);

export function EventTable({
  events,
  hasMore,
  onLoadMore,
}: {
  events: EventRecord[];
  hasMore: boolean;
  onLoadMore: () => void;
}) {
  const parent = useRef<HTMLDivElement>(null);
  const [visibility, setVisibility] = useState<ColumnVisibilityState>({
    externalId: false,
  });
  const table = useTable({
    data: events,
    columns,
    features,
    state: { columnVisibility: visibility },
    onColumnVisibilityChange: setVisibility,
    getRowId: (row) => row.id,
  });
  const rows = table.getRowModel().rows;
  const columnLayout = {
    gridTemplateColumns: `minmax(12rem, 1.5fr) repeat(${Math.max(0, table.getVisibleLeafColumns().length - 1)}, minmax(9rem, 1fr))`,
  };
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parent.current,
    estimateSize: () => 54,
    overscan: 8,
    initialRect: { width: 900, height: 480 },
  });

  return (
    <section className="event-table-panel" aria-labelledby="event-table-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Explorer</p>
          <h2 id="event-table-title">Accepted events</h2>
        </div>
        <Popover.Root>
          <Popover.Trigger asChild>
            <button className="column-menu-trigger">
              <Columns3 aria-hidden="true" /> Columns
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content className="column-menu-content" align="end" sideOffset={8}>
              {table.getAllLeafColumns().map((column) => (
                <label key={column.id}>
                  <input
                    type="checkbox"
                    checked={column.getIsVisible()}
                    onChange={column.getToggleVisibilityHandler()}
                  />{" "}
                  {String(column.columnDef.header)}
                </label>
              ))}
              <Popover.Arrow className="column-menu-arrow" />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
      <div className="virtual-table" role="table" aria-rowcount={events.length} ref={parent}>
        <div className="virtual-head" role="row" style={columnLayout}>
          {table.getVisibleLeafColumns().map((column) => (
            <span role="columnheader" key={column.id}>
              {String(column.columnDef.header)}
            </span>
          ))}
        </div>
        <div className="virtual-body" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index];
            return (
              <a
                href={`/events/${row.original.id}`}
                className="virtual-row"
                role="row"
                data-event-row
                key={row.id}
                tabIndex={0}
                style={{ ...columnLayout, transform: `translateY(${virtualRow.start}px)` }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    (event.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
                  }
                  if (event.key === "ArrowUp") {
                    (event.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
                  }
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <span role="cell" key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </span>
                ))}
              </a>
            );
          })}
        </div>
      </div>
      {hasMore && (
        <button className="button load-more" onClick={onLoadMore}>
          Load next keyset page
        </button>
      )}
    </section>
  );
}
