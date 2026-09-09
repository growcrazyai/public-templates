import { PageHeader } from "@/components/shell/page-header";
import { ListingGrid } from "@/features/marketplace/listing-grid";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const categories = new Set(["furniture", "lighting", "audio", "outdoors", "studio"]);
const sorts = new Set(["newest", "price-asc", "price-desc"]);
export default async function ListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : "";
  const category = typeof raw.category === "string" && categories.has(raw.category) ? raw.category : "";
  const minPrice = number(raw.minPrice, 0, 0, 10_000);
  const maxPrice = number(raw.maxPrice, 10_000, 1, 10_000);
  const sort = typeof raw.sort === "string" && sorts.has(raw.sort) ? raw.sort as "newest" | "price-asc" | "price-desc" : "newest";
  const page = number(raw.page, 1, 1, 10_000);
  const query = { q, category, minPrice: Math.min(minPrice, maxPrice), maxPrice, sort, page };
  const result = await serverApi.listListings({ ...query, minPrice: query.minPrice * 100, maxPrice: query.maxPrice * 100, status: "active" });
  return <div className="space-y-7"><PageHeader eyebrow="Second Shelf" title="Objects worth another chapter" description="Search repaired furniture, tested equipment, and working tools listed by six independent sellers." /><ListingGrid listings={result.data} pageInfo={result.pageInfo} query={query} /></div>;
}
function number(value: string | string[] | undefined, fallback: number, minimum: number, maximum: number) { const candidate = typeof value === "string" ? Number(value) : fallback; return Number.isInteger(candidate) && candidate >= minimum && candidate <= maximum ? candidate : fallback; }
