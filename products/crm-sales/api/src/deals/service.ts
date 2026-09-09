import { AppError } from "../errors/app-error.js";
import type { ActivityRepository } from "../activities/repository.js";
import { allowedNext, conflict, type DealRepository } from "./repository.js";
import type { ChangeDealStageInput, ListDealsQuery } from "./schema.js";

export function createDealService(repository: DealRepository, activities: ActivityRepository) {
  return {
    list: (query: ListDealsQuery) => repository.list(query),
    async get(id: string) { const item = await repository.get(id); if (!item) throw new AppError(404, "DEAL_NOT_FOUND", "Deal not found."); return item; },
    async changeStage(id: string, input: ChangeDealStageInput) {
      const current = await repository.get(id);
      if (!current) throw new AppError(404, "DEAL_NOT_FOUND", "Deal not found.");
      if (current.updatedAt !== input.updatedAt) throw conflict();
      if (!allowedNext[current.stage].includes(input.stage)) throw new AppError(409, "DEAL_STAGE_CONFLICT", `${title(current.stage)} deals cannot move to ${title(input.stage)}.`);
      const changed = await repository.changeStage(id, input);
      if (!changed) throw new AppError(404, "DEAL_NOT_FOUND", "Deal not found.");
      await activities.create({ recordType: "deal", recordId: id, kind: "note", summary: `${title(current.stage)} → ${title(input.stage)} stage change`, actorName: input.actorName, occurredAt: changed.updatedAt });
      return changed;
    },
  };
}
function title(value: string) { return `${value[0]!.toUpperCase()}${value.slice(1)}`; }
export type DealService = ReturnType<typeof createDealService>;
