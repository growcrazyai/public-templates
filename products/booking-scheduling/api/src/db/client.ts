import { MongoClient, type Collection } from "mongodb";

import type { Note } from "../notes/schema.js";
import type { AvailabilityException, AvailabilityRule } from "../availability/schema.js";
import type { Booking } from "../bookings/schema.js";
import type { BookingService } from "../services/schema.js";

type NoteDocument = Omit<Note, "id">;
type RuleDocument = Omit<AvailabilityRule, "id">; type ExceptionDocument = Omit<AvailabilityException, "id">;
type BookingDocument = Omit<Booking, "id"> & { slotKey?: string }; type ServiceDocument = Omit<BookingService, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  availabilityRules: Collection<RuleDocument>; availabilityExceptions: Collection<ExceptionDocument>;
  bookings: Collection<BookingDocument>; services: Collection<ServiceDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    availabilityRules: database.collection<RuleDocument>("availabilityRules"), availabilityExceptions: database.collection<ExceptionDocument>("availabilityExceptions"),
    bookings: database.collection<BookingDocument>("bookings"), services: database.collection<ServiceDocument>("services"),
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
