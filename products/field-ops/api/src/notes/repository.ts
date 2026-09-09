import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type {
  CreateNoteInput,
  ListNotesQuery,
  Note,
  UpdateNoteInput,
} from "./schema.js";

export type NotesPage = {
  data: Note[];
  pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean };
};

export interface NoteRepository {
  list(query: ListNotesQuery): Promise<NotesPage>;
  get(id: string): Promise<Note | null>;
  create(input: CreateNoteInput): Promise<Note>;
  update(id: string, input: UpdateNoteInput): Promise<Note | null>;
  delete(id: string): Promise<boolean>;
}

function sortNotes(notes: Note[], sort: ListNotesQuery["sort"]): Note[] {
  return notes.toSorted((left, right) => {
    if (left.pinned !== right.pinned) return left.pinned ? -1 : 1;
    if (sort === "title-asc" || sort === "title-desc") {
      const value = left.title.localeCompare(right.title);
      return sort === "title-asc" ? value : -value;
    }
    const value = left.updatedAt.localeCompare(right.updatedAt);
    return sort === "updated-asc" ? value : -value;
  });
}

export function createMemoryNoteRepository(initial: Note[]): NoteRepository {
  let notes = structuredClone(initial);
  let sequence = 0;
  const nextTimestamp = () =>
    new Date(Date.UTC(2026, 8, 3, 9, 0, sequence++)).toISOString();

  return {
    async list(query) {
      const needle = query.q.toLocaleLowerCase();
      const filtered = needle
        ? notes.filter((note) =>
            `${note.title}\n${note.body}`.toLocaleLowerCase().includes(needle),
          )
        : notes;
      const ordered = sortNotes(filtered, query.sort);
      const pageSize = 10;
      const start = (query.page - 1) * pageSize;
      return {
        data: ordered.slice(start, start + pageSize),
        pageInfo: {
          page: query.page,
          pageSize,
          total: filtered.length,
          hasNext: start + pageSize < filtered.length,
        },
      };
    },
    async get(id) {
      return structuredClone(notes.find((note) => note.id === id) ?? null);
    },
    async create(input) {
      const timestamp = nextTimestamp();
      const note: Note = {
        id: new ObjectId().toHexString(),
        title: input.title,
        body: input.body,
        pinned: input.pinned,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      notes.push(note);
      return structuredClone(note);
    },
    async update(id, input) {
      const index = notes.findIndex((note) => note.id === id);
      const current = notes[index];
      if (!current) return null;
      if (current.updatedAt !== input.updatedAt) throw AppError.conflict();
      const updated: Note = {
        ...current,
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.body === undefined ? {} : { body: input.body }),
        ...(input.pinned === undefined ? {} : { pinned: input.pinned }),
        updatedAt: nextTimestamp(),
      };
      notes[index] = updated;
      return structuredClone(updated);
    },
    async delete(id) {
      const next = notes.filter((note) => note.id !== id);
      const deleted = next.length !== notes.length;
      notes = next;
      return deleted;
    },
  };
}

type NoteDocument = Omit<Note, "id">;

function fromDocument(document: WithId<NoteDocument>): Note {
  return { ...document, id: document._id.toHexString() };
}

export function createMongoNoteRepository(
  collection: Collection<NoteDocument>,
): NoteRepository {
  return {
    async list(query) {
      const filter: Filter<NoteDocument> = query.q
        ? { $text: { $search: query.q } }
        : {};
      const direction = query.sort.endsWith("asc") ? 1 : -1;
      const sort = query.sort.startsWith("title")
        ? { pinned: -1 as const, title: direction as 1 | -1, _id: 1 as const }
        : {
            pinned: -1 as const,
            updatedAt: direction as 1 | -1,
            _id: 1 as const,
          };
      const pageSize = 10;
      const [documents, total] = await Promise.all([
        collection
          .find(filter, {
            projection: {
              title: 1,
              body: 1,
              pinned: 1,
              createdAt: 1,
              updatedAt: 1,
            },
          })
          .sort(sort)
          .skip((query.page - 1) * pageSize)
          .limit(pageSize)
          .toArray(),
        collection.countDocuments(filter),
      ]);
      return {
        data: documents.map(fromDocument),
        pageInfo: {
          page: query.page,
          pageSize,
          total,
          hasNext: query.page * pageSize < total,
        },
      };
    },
    async get(id) {
      const document = await collection.findOne(
        { _id: new ObjectId(id) },
        {
          projection: {
            title: 1,
            body: 1,
            pinned: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
      );
      return document ? fromDocument(document) : null;
    },
    async create(input) {
      const timestamp = new Date().toISOString();
      const document: NoteDocument = {
        ...input,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      const result = await collection.insertOne(document);
      return { ...document, id: result.insertedId.toHexString() };
    },
    async update(id, input) {
      const { updatedAt, ...changes } = input;
      const nextTimestamp = new Date().toISOString();
      const values: Partial<NoteDocument> = { updatedAt: nextTimestamp };
      if (changes.title !== undefined) values.title = changes.title;
      if (changes.body !== undefined) values.body = changes.body;
      if (changes.pinned !== undefined) values.pinned = changes.pinned;
      const result = await collection.findOneAndUpdate(
        { _id: new ObjectId(id), updatedAt },
        { $set: values },
        {
          returnDocument: "after",
          projection: {
            title: 1,
            body: 1,
            pinned: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
      );
      if (result) return fromDocument(result);
      if (await collection.countDocuments({ _id: new ObjectId(id) }))
        throw AppError.conflict();
      return null;
    },
    async delete(id) {
      return (
        (await collection.deleteOne({ _id: new ObjectId(id) })).deletedCount ===
        1
      );
    },
  };
}
