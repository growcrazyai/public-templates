import type { APIRoute } from "astro";
import {
  getRsvpAvailability,
  rsvpSchema,
  storeRsvp,
} from "../../schemas/contact";

export const prerender = false;

export const GET: APIRoute = async () => Response.json(getRsvpAvailability());

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const parsed = rsvpSchema.safeParse(
      Object.fromEntries(await request.formData()),
    );
    if (!parsed.success) {
      const params = new URLSearchParams({ rsvp: "validation-error" });
      for (const issue of parsed.error.issues)
        params.append("error", issue.message);
      return redirect(`/?${params}#rsvp`, 303);
    }
    if (parsed.data.website) return redirect("/?rsvp=success#rsvp", 303);
    const result = storeRsvp(parsed.data);
    if (result.status === "full") return redirect("/?rsvp=full#rsvp", 303);
    const params = new URLSearchParams({
      rsvp: "success",
      reference: result.rsvp.reference,
    });
    if (result.status === "duplicate") params.set("existing", "true");
    return redirect(`/?${params}#rsvp`, 303);
  } catch {
    return redirect("/?rsvp=server-error#rsvp", 303);
  }
};
