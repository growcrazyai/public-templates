import { Router } from "express";
import { validate } from "../middleware/validate.js";
import type { OrderService } from "./service.js";
import { createCheckoutSchema, listOrdersQuerySchema, orderParamsSchema, paymentEventSchema, updateOrderStatusSchema } from "./schema.js";

export function createOrderRoutes(service: OrderService) {
  const router = Router();
  router.get("/customers", async (_request, response, next) => { try { response.json({ data: await service.customers() }); } catch (error) { next(error); } });
  router.get("/orders", validate({ query: listOrdersQuerySchema }), async (request, response, next) => { try { response.json(await service.list(request.query)); } catch (error) { next(error); } });
  router.post("/orders/checkout", validate({ body: createCheckoutSchema }), async (request, response, next) => { try { response.status(201).json({ data: await service.checkout(request.body) }); } catch (error) { next(error); } });
  router.post("/orders/fake-complete/:id", validate({ params: orderParamsSchema }), async (request, response, next) => { try { response.json({ data: await service.completeFakeCheckout(String(request.params.id)) }); } catch (error) { next(error); } });
  router.post("/orders/webhook", validate({ body: paymentEventSchema }), async (request, response, next) => { try { response.json({ data: await service.webhook(request.body, request.header("x-demo-signature")) }); } catch (error) { next(error); } });
  router.get("/orders/:id", validate({ params: orderParamsSchema }), async (request, response, next) => { try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); } });
  router.patch("/orders/:id/status", validate({ params: orderParamsSchema, body: updateOrderStatusSchema }), async (request, response, next) => { try { response.json({ data: await service.updateStatus(String(request.params.id), request.body) }); } catch (error) { next(error); } });
  return router;
}
