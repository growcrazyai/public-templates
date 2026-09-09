import { getWebEnv } from "@/lib/env";

async function proxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const incoming = new URL(request.url);
  const target = new URL(
    `/api/${path.join("/")}${incoming.search}`,
    getWebEnv().API_URL,
  );
  const headers = new Headers();
  for (const name of [
    "accept",
    "authorization",
    "content-type",
    "cookie",
    "x-demo-signature",
    "x-request-id",
    "sec-fetch-site",
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = await fetch(target, {
    method: request.method,
    headers,
    ...(request.method === "GET" || request.method === "HEAD"
      ? {}
      : { body: await request.arrayBuffer() }),
    cache: "no-store",
  });
  const outgoing = new Headers();
  for (const name of ["content-type", "set-cookie", "x-request-id"]) {
    const value = response.headers.get(name);
    if (value) outgoing.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    headers: outgoing,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
