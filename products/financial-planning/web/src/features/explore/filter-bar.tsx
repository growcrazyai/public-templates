import { Filter, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { DateRangePicker } from "./date-range";

export type ExploreSearch = {
  category?: "salary" | "consulting" | "housing" | "groceries" | "transport" | "utilities" | "insurance" | "software" | "travel";
  account?: "operating" | "reserve";
  sort?: "newest" | "oldest" | "amount_desc" | "amount_asc";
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
    defaultValues: { sort: "newest", start: "2025-09-01", end: "2026-08-31", ...initial },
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
      <DateRangePicker start={initial.start} end={initial.end} register={register} />
      <label>
        Category
        <select {...register("category")}>
          <option value="">All categories</option>
          <option value="salary">Salary</option><option value="consulting">Consulting</option>
          <option value="housing">Housing</option><option value="groceries">Groceries</option>
          <option value="transport">Transport</option><option value="utilities">Utilities</option>
          <option value="insurance">Insurance</option><option value="software">Software</option>
          <option value="travel">Travel</option>
        </select>
      </label>
      <label>
        Account
        <select {...register("account")}>
          <option value="">All accounts</option>
          <option value="operating">Operating</option>
          <option value="reserve">Reserve</option>
        </select>
      </label>
      <label>
        Sort
        <select {...register("sort")}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="amount_desc">Highest amount</option>
          <option value="amount_asc">Lowest amount</option>
        </select>
      </label>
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
