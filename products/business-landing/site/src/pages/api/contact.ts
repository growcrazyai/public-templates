import type { APIRoute } from "astro";
import {
  contactSchema,
  getEnquiryCount,
  storeEnquiry,
} from "../../schemas/contact";

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ count: getEnquiryCount() }), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const values = Object.fromEntries(await request.formData());
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const params = new URLSearchParams({ status: "validation-error" });
      for (const issue of parsed.error.issues)
        params.append("error", issue.message);
      return redirect(`/?${params}#contact`, 303);
    }
    const enquiry = storeEnquiry(parsed.data);
    return redirect(
      `/contact/confirmed/?reference=${encodeURIComponent(enquiry.reference)}`,
      303,
    );
  } catch {
    return redirect("/?status=server-error#contact", 303);
  }
};
