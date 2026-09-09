import type { CommentRepository } from "./repository.js";
import type { CreateCommentInput, ListCommentsQuery } from "./schema.js";
export function createCommentService(repository: CommentRepository) { return { list: (query: unknown) => repository.list(query as ListCommentsQuery), create: (input: CreateCommentInput) => repository.create(input) }; }
export type CommentService = ReturnType<typeof createCommentService>;
