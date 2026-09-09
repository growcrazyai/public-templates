import type { APIRoute } from "astro";
import {
  getWaitlistCount,
  joinWaitlist,
  waitlistSchema,
} from "../../schemas/waitlist";

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ count: getWaitlistCount() }), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

export const POST: APIRoute = async ({ request, redirect }) => {
  try {
    const values = Object.fromEntries(await request.formData());
    const parsed = waitlistSchema.safeParse(values);
    if (!parsed.success)
      return redirect(
        "/?waitlist=waitlist-validation-error#waitlist-title",
        303,
      );
    const result = joinWaitlist(parsed.data.email);
    return redirect(
      `/waitlist/confirmed/?joined=${result.added ? "new" : "existing"}`,
      303,
    );
  } catch {
    return redirect("/?waitlist=waitlist-server-error#waitlist-title", 303);
  }
};
