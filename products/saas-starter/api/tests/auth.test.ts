import request from "supertest";
import { describe, expect, it } from "vitest";

import { createSaasTestApp } from "./saas-test-app.js";

describe("authentication pack", () => {
  it("creates a verified session cookie and exposes account/session controls", async () => {
    const agent = request.agent(createSaasTestApp());
    const signedIn = await agent
      .post("/api/auth/session")
      .set("content-type", "application/json")
      .send({
        email: "owner@example.test",
        password: "correct-horse-battery-staple",
      });

    expect(signedIn.status).toBe(201);
    expect(signedIn.headers["set-cookie"]?.[0]).toContain("saas_session=");
    expect(signedIn.body.data.user).toMatchObject({
      email: "owner@example.test",
      state: "verified",
    });

    const session = await agent.get("/api/auth/session");
    expect(session.status).toBe(200);
    expect(session.body.data.user.email).toBe("owner@example.test");

    const sessions = await agent.get("/api/auth/sessions");
    expect(sessions.status).toBe(200);
    expect(sessions.body.data).toHaveLength(1);

    const profile = await agent
      .patch("/api/auth/profile")
      .set("content-type", "application/json")
      .send({ name: "Mira Chen" });
    expect(profile.body.data.name).toBe("Mira Chen");

    expect((await agent.delete("/api/auth/session")).status).toBe(204);
    expect((await agent.get("/api/auth/session")).status).toBe(401);
  });

  it("distinguishes unverified and disabled fixtures without leaking credentials", async () => {
    const app = createSaasTestApp();
    const bad = await request(app)
      .post("/api/auth/session")
      .set("content-type", "application/json")
      .send({ email: "owner@example.test", password: "wrong-password" });
    const unverified = await request(app)
      .post("/api/auth/session")
      .set("content-type", "application/json")
      .send({
        email: "admin@example.test",
        password: "correct-horse-battery-staple",
      });
    const disabled = await request(app)
      .post("/api/auth/session")
      .set("content-type", "application/json")
      .send({
        email: "member@example.test",
        password: "correct-horse-battery-staple",
      });

    expect(bad.body.error).toMatchObject({
      code: "INVALID_CREDENTIALS",
      message: "Email or password is incorrect.",
    });
    expect(unverified.body.error.code).toBe("EMAIL_UNVERIFIED");
    expect(disabled.body.error.code).toBe("ACCOUNT_DISABLED");
    expect(bad.body.error).not.toHaveProperty("fields.password");
  });

  it("keeps recovery enumeration-safe and rejects expired reset tokens", async () => {
    const app = createSaasTestApp();
    const known = await request(app)
      .post("/api/auth/password/forgot")
      .set("content-type", "application/json")
      .send({ email: "owner@example.test" });
    const unknown = await request(app)
      .post("/api/auth/password/forgot")
      .set("content-type", "application/json")
      .send({ email: "nobody@example.test" });

    expect(known.status).toBe(202);
    expect(known.body).toEqual(unknown.body);
    expect(known.body).toEqual({ data: { accepted: true } });

    const expired = await request(app)
      .post("/api/auth/password/reset")
      .set("content-type", "application/json")
      .send({
        token: "expired-reset-token",
        password: "a-new-secure-passphrase",
      });
    expect(expired.status).toBe(410);
    expect(expired.body.error.code).toBe("TOKEN_EXPIRED");
  });

  it("reports an expired session distinctly and removes it", async () => {
    const app = createSaasTestApp();
    const expired = await request(app)
      .get("/api/auth/session")
      .set("authorization", "Bearer expired-session-token");
    const repeated = await request(app)
      .get("/api/auth/session")
      .set("authorization", "Bearer expired-session-token");

    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe("SESSION_EXPIRED");
    expect(repeated.status).toBe(401);
    expect(repeated.body.error.code).toBe("AUTH_REQUIRED");
  });

  it("registers an unverified account and enforces verification expiry and resend cooldown", async () => {
    const deliveries: Array<{ to: string; subject: string; text: string }> = [];
    const app = createSaasTestApp(async (message) => {
      deliveries.push(message);
    });
    const registration = await request(app)
      .post("/api/auth/registration")
      .set("content-type", "application/json")
      .send({
        name: "Avery Stone",
        email: "avery@example.test",
        password: "a-secure-passphrase",
      });
    expect(registration.status).toBe(201);
    expect(registration.body.data).toMatchObject({ state: "unverified" });
    expect(deliveries[0]).toMatchObject({
      to: "avery@example.test",
      subject: expect.stringContaining("Verify"),
    });

    const expired = await request(app)
      .post("/api/auth/verify-email")
      .set("content-type", "application/json")
      .send({ token: "expired-verification-token" });
    expect(expired.status).toBe(410);
    expect(expired.body.error.code).toBe("TOKEN_EXPIRED");

    const first = await request(app)
      .post("/api/auth/verification/resend")
      .set("content-type", "application/json")
      .send({ email: "admin@example.test" });
    const cooldown = await request(app)
      .post("/api/auth/verification/resend")
      .set("content-type", "application/json")
      .send({ email: "admin@example.test" });
    expect(first.status).toBe(202);
    expect(cooldown.status).toBe(429);
    expect(cooldown.body.error.code).toBe("RESEND_COOLDOWN");
  });

  it("completes seeded verification and reset journeys", async () => {
    const verificationApp = createSaasTestApp();
    const verified = await request(verificationApp)
      .post("/api/auth/verify-email")
      .set("content-type", "application/json")
      .send({ token: "valid-verification-token" });
    expect(verified.status).toBe(200);
    expect(verified.body.data).toMatchObject({
      email: "admin@example.test",
      state: "verified",
    });
    expect(
      (
        await request(verificationApp)
          .post("/api/auth/session")
          .set("content-type", "application/json")
          .send({
            email: "admin@example.test",
            password: "correct-horse-battery-staple",
          })
      ).status,
    ).toBe(201);

    const resetApp = createSaasTestApp();
    const reset = await request(resetApp)
      .post("/api/auth/password/reset")
      .set("content-type", "application/json")
      .send({ token: "valid-reset-token", password: "replacement-passphrase" });
    expect(reset.status).toBe(200);
    expect(
      (
        await request(resetApp)
          .post("/api/auth/session")
          .set("content-type", "application/json")
          .send({
            email: "owner@example.test",
            password: "replacement-passphrase",
          })
      ).status,
    ).toBe(201);
  });
});
