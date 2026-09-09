import { AppError } from "../errors/app-error.js";
import type { Approver, CreateRequestInput, ListRequestsQuery, RequestStatus, TransitionRequestInput } from "./schema.js";
import type { RequestRepository } from "./repository.js";

const transitions: Record<RequestStatus, Partial<Record<TransitionRequestInput["action"], RequestStatus>>> = {
  draft: { submit: "submitted" },
  submitted: { approve: "approved", reject: "rejected" },
  approved: { archive: "archived" },
  rejected: { archive: "archived" },
  archived: {},
};

export function createRequestService(repository: RequestRepository, approvers: Approver[]) {
  return {
    list(query: ListRequestsQuery) {
      return repository.list(query);
    },
    async get(id: string) {
      const item = await repository.get(id);
      if (!item) throw new AppError(404, "REQUEST_NOT_FOUND", "Request not found.");
      return item;
    },
    create(input: CreateRequestInput) {
      const approver = approvers.find((item) => item.id === input.approverId);
      if (!approver) throw new AppError(400, "APPROVER_NOT_FOUND", "Choose an available approver.", { approverId: ["Choose an available approver"] });
      return repository.create(input, approver);
    },
    async transition(id: string, input: TransitionRequestInput) {
      const current = await repository.get(id);
      if (!current) throw new AppError(404, "REQUEST_NOT_FOUND", "Request not found.");
      const next = transitions[current.status][input.action];
      if (!next) {
        const allowed = current.status === "draft" ? "submitted" : current.status === "submitted" ? "approved or rejected" : current.status === "approved" || current.status === "rejected" ? "archived" : "left unchanged";
        throw new AppError(409, "REQUEST_TRANSITION_CONFLICT", `${current.status[0]!.toUpperCase()}${current.status.slice(1)} requests can only be ${allowed}.`);
      }
      if ((input.action === "approve" || input.action === "reject") && input.actorId !== current.approver.id) {
        throw new AppError(403, "APPROVER_MISMATCH", "Only the assigned approver can decide this request.");
      }
      const actorName = input.action === "approve" || input.action === "reject" ? current.approver.name : input.actorName;
      const updated = await repository.transition(id, current.status, next, { ...input, actorName });
      if (!updated) throw new AppError(404, "REQUEST_NOT_FOUND", "Request not found.");
      return updated;
    },
  };
}

export type RequestService = ReturnType<typeof createRequestService>;
