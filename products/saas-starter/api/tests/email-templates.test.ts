import { describe, expect, it } from "vitest";

import {
  passwordResetEmail,
  verificationEmail,
} from "../src/auth/email-templates.js";

describe("auth email templates", () => {
  it("renders restrained single-use verification and recovery messages", () => {
    const verification = verificationEmail(
      "Mira",
      "mira@example.test",
      "verify-token",
    );
    const reset = passwordResetEmail(
      "Mira",
      "mira@example.test",
      "reset-token",
    );

    expect(verification).toMatchObject({
      to: "mira@example.test",
      subject: expect.stringContaining("Verify"),
    });
    expect(verification.text).toContain("verify-token");
    expect(reset).toMatchObject({
      to: "mira@example.test",
      subject: expect.stringContaining("Reset"),
    });
    expect(reset.text).toContain("reset-token");
    expect(reset.text).toContain("expires in one hour");
  });
});
