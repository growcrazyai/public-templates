import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  const notes = database.collection("notes");
  await notes.createIndex(
    { title: "text", body: "text" },
    { name: "notes_search" },
  );
  await notes.createIndex(
    { pinned: -1, updatedAt: -1, _id: 1 },
    { name: "notes_updated" },
  );
  await notes.createIndex(
    { pinned: -1, title: 1, _id: 1 },
    { name: "notes_title" },
  );
}

export async function down(database: Db): Promise<void> {
  const notes = database.collection("notes");
  await notes.dropIndex("notes_search");
  await notes.dropIndex("notes_updated");
  await notes.dropIndex("notes_title");
}
