import { Filter, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { DateRangePicker } from "./date-range";

export type ExploreSearch = {
  q?: string;
  category?: "handoff" | "inspection" | "repair" | "review";
  region?: "north" | "south" | "west";
  sort?: "newest" | "oldest" | "value_desc" | "value_asc";
  start?: string;
  end?: string;
};

export function FilterBar({
  initial = {},
  onApply,
}: {
  initial?: ExploreSearch;
  onApply?: (search: ExploreSearch) => void;
}) {
  const { register, handleSubmit } = useForm<ExploreSearch>({
    defaultValues: { sort: "newest", start: "2026-06-01", end: "2026-08-29", ...initial },
  });
  function apply(values: ExploreSearch) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (!value) continue;
      const text = String(value).trim();
      if (text) params.set(key, text);
    }
    const search = Object.fromEntries(params) as ExploreSearch;
    if (onApply) onApply(search);
    else {
      window.history.pushState({}, "", `${window.location.pathname}?${params}`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  }
  return (
    <form className="filter-bar" onSubmit={handleSubmit(apply)}>
      <div className="filter-title">
        <Filter aria-hidden="true" />
        <span>Filter context</span>
      </div>
      <label>
        Search events
        <input type="search" placeholder="Name or checkpoint" {...register("q")} />
      </label>
      <label>
        Category
        <select {...register("category")}>
          <option value="">All categories</option>
          <option value="handoff">Handoff</option>
          <option value="inspection">Inspection</option>
          <option value="repair">Repair</option>
          <option value="review">Review</option>
        </select>
      </label>
      <label>
        Region
        <select {...register("region")}>
          <option value="">All regions</option>
          <option value="north">North</option>
          <option value="south">South</option>
          <option value="west">West</option>
        </select>
      </label>
      <label>
        Sort
        <select {...register("sort")}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="value_desc">Highest value</option>
          <option value="value_asc">Lowest value</option>
        </select>
      </label>
      <DateRangePicker start={initial.start} end={initial.end} register={register} />
      <div className="filter-actions">
        <button className="button" type="submit">
          Apply filters
        </button>
        <a className="icon-button" href={window.location.pathname} aria-label="Clear filters">
          <RotateCcw aria-hidden="true" />
        </a>
      </div>
    </form>
  );
}
