import { describe, expect, test } from "vitest";

import { ownedDatabase } from "../src/bootstrap/first-use.js";

describe("owned bootstrap namespace", () => {
  test("admits only an explicit named loopback application namespace", () => {
    expect(ownedDatabase("mongodb://127.0.0.1:27017/notes")).toBe("notes");
    expect(ownedDatabase("mongodb://user:password@localhost:27017/application")).toBe("application");
  });

  test.each([
    "mongodb://other.example/notes",
    "mongodb+srv://localhost/notes",
    "mongodb://localhost/",
    "mongodb://localhost/admin",
    "mongodb://localhost/notes?replicaSet=other",
    "mongodb://localhost/notes#untrusted",
    "mongodb://127.0.0.1/notes/other",
    "not-a-uri",
  ])("refuses unproven scope %s", (uri) => {
    expect(() => ownedDatabase(uri)).toThrow("bootstrap-scope-unproven");
  });
});
