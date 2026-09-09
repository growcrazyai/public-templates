import { Binary, ObjectId, type Collection } from "mongodb";

import type { Capture, CaptureFields } from "./schema.js";

export type PhotoInput = {
  fileName: string;
  mimeType: "image/jpeg" | "image/png";
  size: number;
  data: Buffer;
};
export interface CaptureRepository {
  create(fields: CaptureFields, photo: PhotoInput): Promise<Capture>;
}

export function createMemoryCaptureRepository(): CaptureRepository {
  let sequence = 0;
  return {
    async create(fields, photo) {
      const { data: _data, ...metadata } = photo;
      return {
        id: new ObjectId().toHexString(),
        ...fields,
        photo: metadata,
        createdAt: `2026-09-03T12:0${sequence++}:00.000Z`,
      };
    },
  };
}

type CaptureDocument = Omit<Capture, "id"> & { photoData?: Binary };
export function createMongoCaptureRepository(
  collection: Collection<CaptureDocument>,
): CaptureRepository {
  return {
    async create(fields, photo) {
      const { data, ...metadata } = photo;
      const document = {
        ...fields,
        photo: metadata,
        photoData: new Binary(data),
        createdAt: new Date().toISOString(),
      };
      const result = await collection.insertOne(document);
      return {
        id: result.insertedId.toHexString(),
        ...fields,
        photo: metadata,
        createdAt: document.createdAt,
      };
    },
  };
}
