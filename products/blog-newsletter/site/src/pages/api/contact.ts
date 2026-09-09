import type { APIRoute } from "astro";
import { contactSchema } from "../../schemas/contact";

export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const values = Object.fromEntries(await request.formData());
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const params = new URLSearchParams({ status: "validation-error" });
      for (const issue of parsed.error.issues)
        params.append("error", issue.message);
      return redirect(`/contact/?${params}`, 303);
    }
    if (parsed.data.website) return redirect("/contact/?status=success", 303);
    return redirect("/contact/?status=success", 303);
  } catch {
    return redirect("/contact/?status=server-error", 303);
  }
};
