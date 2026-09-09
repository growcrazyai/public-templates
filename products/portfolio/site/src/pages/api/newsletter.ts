import type { APIRoute } from "astro";
import { newsletterSchema } from "../../schemas/newsletter";

export const prerender = false;

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const values = Object.fromEntries(await request.formData());
    const parsed = newsletterSchema.safeParse(values);
    if (!parsed.success)
      return redirect(
        "/articles/?newsletter=newsletter-validation-error#newsletter-title",
        303,
      );
    return redirect(
      "/articles/?newsletter=newsletter-success#newsletter-title",
      303,
    );
  } catch {
    return redirect(
      "/articles/?newsletter=newsletter-server-error#newsletter-title",
      303,
    );
  }
};
