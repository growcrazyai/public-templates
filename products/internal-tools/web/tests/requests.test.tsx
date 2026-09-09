import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RequestForm } from "@/features/requests/request-form";
import { RequestTable } from "@/features/requests/request-table";
import type { InternalRequest } from "@/lib/api/client";

const requestFixture: InternalRequest = {
  id: "67c000000000000000000005",
  title: "Support export permission",
  type: "access",
  description: "Temporary export permission for backlog reconciliation.",
  requesterName: "Nadia Cole",
  costCenter: "Support",
  approver: { id: "67b000000000000000000001", name: "Leah Chen", email: "leah@example.test" },
  status: "submitted",
  auditTrail: [{ id: "67d000000000000000000011", action: "created", actorId: "requester-5", actorName: "Nadia Cole", fromStatus: null, toStatus: "draft", occurredAt: "2026-08-14T08:30:00.000Z" }],
  createdAt: "2026-08-14T08:30:00.000Z",
  updatedAt: "2026-08-14T09:30:00.000Z",
};

describe("request surfaces", () => {
  it("renders workflow identity, type, status, approver, and detail destination", () => {
    render(<RequestTable requests={[requestFixture]} pageInfo={{ page: 1, pageSize: 10, total: 1, hasNext: false }} query={{ q: "", sort: "updated-desc", page: 1 }} />);
    expect(screen.getByRole("link", { name: "Support export permission" })).toHaveAttribute("href", `/requests/${requestFixture.id}`);
    expect(screen.getByText("Access", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Submitted")).toBeInTheDocument();
    expect(screen.getByText("Leah Chen")).toBeInTheDocument();
  });

  it("keeps the multi-section draft local until valid input is submitted", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue(undefined);
    render(<RequestForm save={save} onSaved={() => undefined} />);

    await user.click(screen.getByRole("button", { name: "Create draft" }));
    expect(save).not.toHaveBeenCalled();
    expect(await screen.findByText("Enter a title")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Title"), "Replace the receiving label printer");
    await user.type(screen.getByLabelText("Expected amount"), "680");
    await user.type(screen.getByLabelText("Business reason"), "The current printer skips labels during receiving.");
    await user.type(screen.getByLabelText("Requester"), "Mira Patel");
    await user.type(screen.getByLabelText("Cost center"), "Warehouse");
    await user.click(screen.getByRole("button", { name: "Create draft" }));

    expect(save).toHaveBeenCalledWith(expect.objectContaining({ type: "expense", amount: 680, approverId: "67b000000000000000000001" }));
  });
});
