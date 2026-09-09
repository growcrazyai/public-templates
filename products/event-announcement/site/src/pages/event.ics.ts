import type { APIRoute } from "astro";
import { eventConfig, siteConfig } from "../config/site";

export const prerender = true;

export const GET: APIRoute = async () => {
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lattice Day//Event 2026//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:20261112@latticeday.example",
    "DTSTAMP:20260903T120000Z",
    "DTSTART:20261112T090000Z",
    "DTEND:20261112T173000Z",
    `SUMMARY:${eventConfig.name}`,
    `DESCRIPTION:${eventConfig.promise}`,
    `LOCATION:${eventConfig.venue}\\, ${eventConfig.street}\\, ${eventConfig.city} ${eventConfig.postcode}`,
    `URL:${siteConfig.url}/`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'attachment; filename="lattice-day-2026.ics"',
      "cache-control": "public, max-age=86400",
    },
  });
};
