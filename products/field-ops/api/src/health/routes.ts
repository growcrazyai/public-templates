import { Router } from "express";

export function createHealthRoutes(
  pingDatabase: () => Promise<boolean>,
): Router {
  const router = Router();
  router.get("/live", (_request, response) =>
    response.json({ status: "live" }),
  );
  router.get("/ready", async (_request, response) => {
    const ready = await pingDatabase();
    response
      .status(ready ? 200 : 503)
      .json({ status: ready ? "ready" : "unavailable" });
  });
  return router;
}
