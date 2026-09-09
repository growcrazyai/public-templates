import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { addCartItemSchema, cartItemParamsSchema, cartParamsSchema, cartSchema, updateCartItemSchema } from "../cart/schema.js";
import { checkoutSessionSchema, createCheckoutSchema, customerSchema, listOrdersQuerySchema, orderParamsSchema, orderSchema, paymentEventSchema, updateOrderStatusSchema } from "../orders/schema.js";
import { listProductsQuerySchema, productIdParamsSchema, productSchema, productSlugParamsSchema, updateProductSchema } from "../products/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const Product = registry.register("Product", productSchema); const Cart = registry.register("Cart", cartSchema); const Order = registry.register("Order", orderSchema); const Customer = registry.register("Customer", customerSchema); const CheckoutSession = registry.register("CheckoutSession", checkoutSessionSchema);
const ProductEnvelope=registry.register("ProductEnvelope",z.object({data:Product}).strict()); const ProductCollectionEnvelope=registry.register("ProductCollectionEnvelope",z.object({data:z.array(Product),pageInfo:PageInfo}).strict()); const CartEnvelope=registry.register("CartEnvelope",z.object({data:Cart}).strict()); const OrderEnvelope=registry.register("OrderEnvelope",z.object({data:Order}).strict()); const OrderCollectionEnvelope=registry.register("OrderCollectionEnvelope",z.object({data:z.array(Order),pageInfo:PageInfo}).strict()); const CustomerCollectionEnvelope=registry.register("CustomerCollectionEnvelope",z.object({data:z.array(Customer)}).strict()); const CheckoutEnvelope=registry.register("CheckoutEnvelope",z.object({data:z.object({order:Order,session:CheckoutSession}).strict()}).strict()); const PaymentDispositionEnvelope=registry.register("PaymentDispositionEnvelope",z.object({data:z.object({disposition:z.enum(["applied","duplicate","out_of_order"])}).strict()}).strict());
const ErrorEnvelope = registry.register(
  "ErrorEnvelope",
  z
    .object({
      error: z
        .object({
          code: z.string(),
          message: z.string(),
          fields: z.record(z.string(), z.array(z.string())).optional(),
          requestId: z.string(),
        })
        .strict(),
    })
    .strict(),
);

const response = (schema: z.ZodType, description: string, example: unknown) => ({
  description,
  content: { "application/json": { schema, example } },
});
const validationExample = {
  error: {
    code: "VALIDATION_ERROR",
    message: "Check the highlighted fields.",
    fields: { title: ["Enter a title"] },
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const notFoundExample = {
  error: { code: "NOTE_NOT_FOUND", message: "Note not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" },
};
const conflictExample = {
  error: {
    code: "NOTE_CONFLICT",
    message: "This note changed after you opened it. Review the latest version and try again.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const internalExample = {
  error: {
    code: "INTERNAL_ERROR",
    message: "The request could not be completed.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const noteExample = {
  id: "65a000000000000000000001",
  title: "Release checklist",
  body: "Confirm the migration, publish the release notes, and watch readiness after deploy.",
  pinned: true,
  createdAt: "2026-08-31T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
};
const productExample={id:"71a000000000000000000001",slug:"arc-desk-lamp",name:"Arc desk lamp",description:"A compact steel lamp with a broad, warm pool of light for late desk sessions.",category:"desk",imagePath:"/products/lighting.svg",active:true,variants:[{id:"71b000000000000000000001",name:"Natural",sku:"OS-01-NA",priceCents:1800,stock:7}],createdAt:"2026-08-12T09:00:00.000Z",updatedAt:"2026-09-01T09:00:00.000Z"};
const cartExample={id:"cart_demo",items:[{productId:productExample.id,productSlug:productExample.slug,productName:productExample.name,variantId:productExample.variants[0]!.id,variantName:"Natural",imagePath:productExample.imagePath,priceCents:1800,quantity:1,availableStock:7}],subtotalCents:1800,updatedAt:"2026-09-03T17:00:00.000Z"};
const orderExample={id:"71d000000000000000000001",number:"OS-2026-0001",customerId:"71c000000000000000000001",customerName:"Mira Patel",customerEmail:"mira@example.test",status:"paid",items:[{productId:productExample.id,productSlug:productExample.slug,productName:productExample.name,variantId:productExample.variants[0]!.id,variantName:"Natural",imagePath:productExample.imagePath,unitPriceCents:1800,quantity:1}],subtotalCents:1800,paymentSessionId:"cs_fake_0001",lastPaymentAt:"2026-09-03T17:10:00.000Z",createdAt:"2026-09-03T17:00:00.000Z",updatedAt:"2026-09-03T17:10:00.000Z"};

registry.registerPath({
  method: "get",
  path: "/api/notes",
  summary: "List notes",
  request: { query: listNotesQuerySchema },
  responses: {
    200: response(NoteCollectionEnvelope, "A page of notes.", {
      data: [noteExample],
      pageInfo: { page: 1, pageSize: 10, total: 18, hasNext: true },
    }),
    400: response(ErrorEnvelope, "The query is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/notes",
  summary: "Create a note",
  request: {
    body: { content: { "application/json": { schema: createNoteSchema } } },
  },
  responses: {
    201: response(NoteEnvelope, "The created note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/notes/{id}",
  summary: "Get a note",
  request: { params: noteParamsSchema },
  responses: {
    200: response(NoteEnvelope, "The requested note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The note identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/notes/{id}",
  summary: "Update a note",
  request: {
    params: noteParamsSchema,
    body: { content: { "application/json": { schema: updateNoteSchema } } },
  },
  responses: {
    200: response(NoteEnvelope, "The updated note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    409: response(ErrorEnvelope, "The update token is stale.", conflictExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/notes/{id}",
  summary: "Delete a note",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The note was deleted." },
    400: response(ErrorEnvelope, "The note identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({method:"get",path:"/api/products",summary:"Browse products",request:{query:listProductsQuerySchema},responses:{200:response(ProductCollectionEnvelope,"A page of products.",{data:[productExample],pageInfo:{page:1,pageSize:12,total:12,hasNext:false}}),400:response(ErrorEnvelope,"The query is invalid.",validationExample),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"get",path:"/api/products/id/{id}",summary:"Get a product by operator identifier",request:{params:productIdParamsSchema},responses:{200:response(ProductEnvelope,"The requested product.",{data:productExample}),400:response(ErrorEnvelope,"The identifier is invalid.",validationExample),404:response(ErrorEnvelope,"The product does not exist.",{error:{code:"PRODUCT_NOT_FOUND",message:"Product not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"get",path:"/api/products/{slug}",summary:"Get a storefront product",request:{params:productSlugParamsSchema},responses:{200:response(ProductEnvelope,"The requested product.",{data:productExample}),400:response(ErrorEnvelope,"The slug is invalid.",validationExample),404:response(ErrorEnvelope,"The product does not exist.",{error:{code:"PRODUCT_NOT_FOUND",message:"Product not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"patch",path:"/api/products/{id}",summary:"Update a catalog product",request:{params:productIdParamsSchema,body:{content:{"application/json":{schema:updateProductSchema}}}},responses:{200:response(ProductEnvelope,"The updated product.",{data:productExample}),400:response(ErrorEnvelope,"The product input is invalid.",validationExample),404:response(ErrorEnvelope,"The product does not exist.",{error:{code:"PRODUCT_NOT_FOUND",message:"Product not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"The product update token is stale.",{error:{code:"PRODUCT_CONFLICT",message:"This product changed after you opened it. Load the current product and try again.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"get",path:"/api/cart/{id}",summary:"Get a cart",request:{params:cartParamsSchema},responses:{200:response(CartEnvelope,"The current cart.",{data:cartExample}),400:response(ErrorEnvelope,"The cart identifier is invalid.",validationExample),404:response(ErrorEnvelope,"The cart does not exist.",{error:{code:"CART_NOT_FOUND",message:"Cart not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"post",path:"/api/cart/{id}/items",summary:"Add a product variant to a cart",request:{params:cartParamsSchema,body:{content:{"application/json":{schema:addCartItemSchema}}}},responses:{200:response(CartEnvelope,"The updated cart.",{data:cartExample}),400:response(ErrorEnvelope,"The cart item is invalid.",validationExample),404:response(ErrorEnvelope,"The variant does not exist.",{error:{code:"VARIANT_NOT_FOUND",message:"Product variant not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"The requested stock is unavailable.",{error:{code:"STOCK_CONFLICT",message:"Only 1 unit is available.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"patch",path:"/api/cart/{id}/items/{variantId}",summary:"Change a cart quantity",request:{params:cartItemParamsSchema,body:{content:{"application/json":{schema:updateCartItemSchema}}}},responses:{200:response(CartEnvelope,"The updated cart.",{data:cartExample}),400:response(ErrorEnvelope,"The quantity is invalid.",validationExample),404:response(ErrorEnvelope,"The cart item does not exist.",{error:{code:"CART_ITEM_NOT_FOUND",message:"Cart item not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"The requested stock is unavailable.",{error:{code:"STOCK_CONFLICT",message:"Only 1 unit is available.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"delete",path:"/api/cart/{id}/items/{variantId}",summary:"Remove a cart item",request:{params:cartItemParamsSchema},responses:{200:response(CartEnvelope,"The updated cart.",{data:{...cartExample,items:[],subtotalCents:0}}),400:response(ErrorEnvelope,"The item identifier is invalid.",validationExample),404:response(ErrorEnvelope,"The cart does not exist.",{error:{code:"CART_NOT_FOUND",message:"Cart not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"get",path:"/api/customers",summary:"List store customers",responses:{200:response(CustomerCollectionEnvelope,"Seeded customers.",{data:[{id:"71c000000000000000000001",name:"Mira Patel",email:"mira@example.test",orderCount:4}]}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"get",path:"/api/orders",summary:"List orders",request:{query:listOrdersQuerySchema},responses:{200:response(OrderCollectionEnvelope,"A page of orders.",{data:[orderExample],pageInfo:{page:1,pageSize:10,total:8,hasNext:false}}),400:response(ErrorEnvelope,"The query is invalid.",validationExample),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"post",path:"/api/orders/checkout",summary:"Create a fake-provider checkout session",request:{body:{content:{"application/json":{schema:createCheckoutSchema}}}},responses:{201:response(CheckoutEnvelope,"The pending order and checkout session.",{data:{order:{...orderExample,status:"pending",lastPaymentAt:undefined},session:{id:"cs_fake_0001",orderId:orderExample.id,provider:"fake",state:"pending",url:`/checkout/success?order=${orderExample.id}`}}}),400:response(ErrorEnvelope,"The checkout details are invalid.",validationExample),404:response(ErrorEnvelope,"The cart does not exist.",{error:{code:"CART_NOT_FOUND",message:"Cart not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"The cart or stock conflicts.",{error:{code:"STOCK_CONFLICT",message:"A cart item is no longer available.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"post",path:"/api/orders/webhook",summary:"Apply a signed fake-provider payment event",request:{body:{content:{"application/json":{schema:paymentEventSchema}}}},responses:{200:response(PaymentDispositionEnvelope,"The event disposition.",{data:{disposition:"applied"}}),400:response(ErrorEnvelope,"The event is invalid.",validationExample),401:response(ErrorEnvelope,"The signature is invalid.",{error:{code:"WEBHOOK_SIGNATURE_INVALID",message:"The webhook signature is invalid.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),404:response(ErrorEnvelope,"The order does not exist.",{error:{code:"ORDER_NOT_FOUND",message:"Order not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"Stock cannot be committed atomically.",{error:{code:"STOCK_CONFLICT",message:"A product sold out before payment completed.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"get",path:"/api/orders/{id}",summary:"Get an order",request:{params:orderParamsSchema},responses:{200:response(OrderEnvelope,"The requested order.",{data:orderExample}),400:response(ErrorEnvelope,"The identifier is invalid.",validationExample),404:response(ErrorEnvelope,"The order does not exist.",{error:{code:"ORDER_NOT_FOUND",message:"Order not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});
registry.registerPath({method:"patch",path:"/api/orders/{id}/status",summary:"Fulfill or refund an order",request:{params:orderParamsSchema,body:{content:{"application/json":{schema:updateOrderStatusSchema}}}},responses:{200:response(OrderEnvelope,"The updated order.",{data:{...orderExample,status:"fulfilled"}}),400:response(ErrorEnvelope,"The status input is invalid.",validationExample),404:response(ErrorEnvelope,"The order does not exist.",{error:{code:"ORDER_NOT_FOUND",message:"Order not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"The status or update token conflicts.",{error:{code:"ORDER_CONFLICT",message:"This order changed after you opened it. Load the current order and try again.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});

registry.registerPath({method:"post",path:"/api/orders/fake-complete/{id}",summary:"Complete the local fake-provider redirect",request:{params:orderParamsSchema},responses:{200:response(OrderEnvelope,"The paid order.",{data:orderExample}),400:response(ErrorEnvelope,"The identifier is invalid.",validationExample),404:response(ErrorEnvelope,"The order does not exist.",{error:{code:"ORDER_NOT_FOUND",message:"Order not found.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),409:response(ErrorEnvelope,"Stock cannot be committed atomically.",{error:{code:"STOCK_CONFLICT",message:"A product sold out before payment completed.",requestId:"01J6N4Q0XK0P6H0Q7K4C1J6A9M"}}),500:response(ErrorEnvelope,"The request failed internally.",internalExample)}});

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Online store API",
    version: "1.0.0",
    description: "Versionless catalog, cart, atomic order payment, and operational health interface.",
  },
});
