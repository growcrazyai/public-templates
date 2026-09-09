import { MongoClient, type Collection } from "mongodb";

import type { Note } from "../notes/schema.js";
import type { Activity } from "../activities/schema.js";
import type { Company } from "../companies/schema.js";
import type { Contact } from "../contacts/schema.js";
import type { Deal } from "../deals/schema.js";

type NoteDocument = Omit<Note, "id">;
type ActivityDocument = Omit<Activity, "id">;
type CompanyDocument = Omit<Company, "id">;
type ContactDocument = Omit<Contact, "id">;
type DealDocument = Omit<Deal, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  activities: Collection<ActivityDocument>;
  companies: Collection<CompanyDocument>;
  contacts: Collection<ContactDocument>;
  deals: Collection<DealDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    activities: database.collection<ActivityDocument>("activities"),
    companies: database.collection<CompanyDocument>("companies"),
    contacts: database.collection<ContactDocument>("contacts"),
    deals: database.collection<DealDocument>("deals"),
    async ping() {
      try {
        return (await database.command({ ping: 1 })).ok === 1;
      } catch {
        return false;
      }
    },
    close: () => client.close(),
  };
}
