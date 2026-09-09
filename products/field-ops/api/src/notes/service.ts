import { AppError } from "../errors/app-error.js";
import type {
  CreateNoteInput,
  ListNotesQuery,
  UpdateNoteInput,
} from "./schema.js";
import type { NoteRepository } from "./repository.js";

export function createNoteService(repository: NoteRepository) {
  return {
    list(query: ListNotesQuery) {
      return repository.list(query);
    },
    async get(id: string) {
      const note = await repository.get(id);
      if (!note) throw AppError.notFound();
      return note;
    },
    create(input: CreateNoteInput) {
      return repository.create(input);
    },
    async update(id: string, input: UpdateNoteInput) {
      const note = await repository.update(id, input);
      if (!note) throw AppError.notFound();
      return note;
    },
    async delete(id: string) {
      if (!(await repository.delete(id))) throw AppError.notFound();
    },
  };
}

export type NoteService = ReturnType<typeof createNoteService>;
