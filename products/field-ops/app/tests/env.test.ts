import { apiBaseUrl } from "../src/lib/env";

describe("browser and native API origins", () => {
  test("browser uses its actual origin", () => {
    expect(apiBaseUrl(true, "https://preview.example", "https://api.example")).toBe("https://preview.example");
  });
  test("native ignores a window-like origin", () => {
    expect(apiBaseUrl(false, "https://unrelated.example", "https://api.example")).toBe("https://api.example");
  });
  test("static export does not require a browser", () => {
    expect(apiBaseUrl(true, undefined, "https://api.example")).toBe("https://api.example");
  });
  test("public credentials are refused", () => {
    expect(() => apiBaseUrl(false, undefined, "https://user:secret@api.example")).toThrow();
  });
});
