import type { APIRoute } from "astro";
import {
  getSubscriberCount,
  joinNewsletter,
  newsletterSchema,
} from "../../schemas/newsletter";

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ count: getSubscriberCount() }), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const values = Object.fromEntries(await request.formData());
    const parsed = newsletterSchema.safeParse(values);
    if (!parsed.success)
      return redirect(
        "/?newsletter=newsletter-validation-error#newsletter-title",
        303,
      );
    const result = joinNewsletter(parsed.data);
    return redirect(
      `/newsletter/confirmed/?joined=${result.joined ? "new" : "existing"}`,
      303,
    );
  } catch {
    return redirect(
      "/?newsletter=newsletter-server-error#newsletter-title",
      303,
    );
  }
};
