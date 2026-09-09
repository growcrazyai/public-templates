import type { APIRoute } from "astro";
import {
  contactSchema,
  getQuoteRequestCount,
  storeQuoteRequest,
} from "../../schemas/contact";

export const prerender = false;

export const GET: APIRoute = async () =>
  Response.json({
    storedRequests: getQuoteRequestCount(),
    delivery: "not-connected",
  });

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const parsed = contactSchema.safeParse(
      Object.fromEntries(await request.formData()),
    );
    if (!parsed.success) {
      const params = new URLSearchParams({ status: "validation-error" });
      for (const issue of parsed.error.issues)
        params.append("error", issue.message);
      return redirect(`/contact/?${params}`, 303);
    }
    if (parsed.data.website) return redirect("/contact/?status=success", 303);
    const stored = storeQuoteRequest(parsed.data);
    return redirect(
      `/contact/?status=success&reference=${stored.reference}`,
      303,
    );
  } catch {
    return redirect("/contact/?status=server-error", 303);
  }
};
