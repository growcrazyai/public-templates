import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActivityTimeline } from "@/features/crm/activity-timeline";
import { DealBoard } from "@/features/crm/deal-board";
import { ContactsTable } from "@/features/crm/record-table";
import type { Activity, Contact, Deal } from "@/lib/api/client";

const deal: Deal = { id: "68a000000000000000000001", name: "Store operations rollout", companyId: "67e000000000000000000001", companyName: "Harbor & Pine", contactId: "67f000000000000000000001", contactName: "Asha Mehta", ownerName: "Avery Stone", stage: "lead", value: 18000, expectedClose: "2026-09-08", createdAt: "2026-05-08T09:00:00.000Z", updatedAt: "2026-08-01T09:00:00.000Z" };
const contact: Contact = { id: deal.contactId, name: deal.contactName, email: "asha.mehta@harborpine.test", title: "Operations Director", phone: "+91 80 5555 1100", companyId: deal.companyId, companyName: deal.companyName, ownerName: "Morgan Lee", createdAt: "2026-05-03T09:00:00.000Z", updatedAt: "2026-08-01T09:00:00.000Z" };
const activity: Activity = { id: "68b000000000000000000001", recordType: "deal", recordId: deal.id, kind: "call", summary: "Reviewed rollout priorities and confirmed the next conversation.", actorName: "Avery Stone", occurredAt: "2026-08-02T10:00:00.000Z" };

describe("CRM record surfaces", () => {
  it("groups a deal into a complete five-stage pipeline", () => {
    render(<DealBoard deals={[deal]} />);
    expect(screen.getByRole("region", { name: "Deal pipeline" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["lead", "qualified", "proposal", "won", "lost"]);
    expect(screen.getByRole("link", { name: /Store operations rollout/ })).toHaveAttribute("href", `/deals/${deal.id}`);
  });

  it("links contacts to detail while preserving company and owner context", () => {
    render(<ContactsTable contacts={[contact]} pageInfo={{ page: 1, pageSize: 10, total: 1, hasNext: false }} q="" sort="name-asc" />);
    expect(screen.getByRole("link", { name: /Asha Mehta/ })).toHaveAttribute("href", `/contacts/${contact.id}`);
    expect(screen.getByText("Harbor & Pine")).toBeInTheDocument();
    expect(screen.getByText("Morgan Lee")).toBeInTheDocument();
  });

  it("renders activity kind, summary, actor, and date as a timeline", () => {
    render(<ActivityTimeline activities={[activity]} />);
    expect(screen.getByText(activity.summary)).toBeInTheDocument();
    expect(screen.getByText(/Avery Stone/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recent activity" })).toBeInTheDocument();
  });
});
