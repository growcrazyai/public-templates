import type { UseFormRegister } from "react-hook-form";
import type { ExploreSearch } from "./filter-bar";

export function DateRangePicker({
  start = "2025-09-01",
  end = "2026-08-31",
  register,
}: {
  start?: string;
  end?: string;
  register: UseFormRegister<ExploreSearch>;
}) {
  return (
    <fieldset className="date-range">
      <legend>Date range</legend>
      <label>
        From
        <input type="date" defaultValue={start} {...register("start")} />
      </label>
      <label>
        To
        <input type="date" defaultValue={end} {...register("end")} />
      </label>
    </fieldset>
  );
}
