import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [products, orders] = await Promise.all([serverApi.listProducts(), serverApi.listOrders()]);
  const paid = orders.data.filter((order) => order.status === "paid").length;
  const lowStock = products.data.filter((product) => product.variants.some((variant) => variant.stock <= 2)).length;
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Store workspace" title="A storefront and stockroom in step" description="See what customers can buy, which orders need attention, and where inventory is tight." actions={<Button asChild><Link href="/shop"><Icon className="size-4" name="shop" />Open shop</Link></Button>} />
      <section aria-label="Collection summary" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Active products</p><p className="mt-3 text-3xl font-semibold">{products.pageInfo.total}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Paid to fulfill</p><p className="mt-3 text-3xl font-semibold">{paid}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Low-stock products</p><p className="mt-3 text-3xl font-semibold">{lowStock}</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Order desk</p>
        <h2 className="mt-3 text-xl font-semibold">Recent orders</h2>
        <div className="mt-5 divide-y divide-border">
          {orders.data.slice(0, 4).map((order) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/orders/${order.id}`} key={order.id}><span><span className="block font-medium">{order.number} · {order.customerName}</span><span className="block text-sm capitalize text-muted-foreground">{order.status}</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}
        </div>
      </section>
    </div>
  );
}
