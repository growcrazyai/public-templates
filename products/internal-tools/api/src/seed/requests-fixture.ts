import type { Approver, AuditEntry, InternalRequest, RequestStatus } from "../requests/schema.js";

export const approverFixture: Approver[] = [
  { id: "67b000000000000000000001", name: "Leah Chen", email: "leah@example.test" },
  { id: "67b000000000000000000002", name: "Owen Brooks", email: "owen@example.test" },
];

const specs = [
  ["Client workshop rail tickets", "expense", "draft", "Rail travel for the September service workshop in Pune.", "Mira Patel", "Client Delivery", 4200, 0],
  ["Analytics sandbox access", "access", "draft", "Read-only access to the analytics sandbox for query validation.", "Jon Bell", "Data", undefined, 1],
  ["Receiving label printer", "purchase", "draft", "Replace the label printer that skips labels during receiving.", "Amara Singh", "Warehouse", 680, 0],
  ["Quarterly planning lunch", "expense", "draft", "Team lunch during the full-day quarterly planning session.", "Theo Grant", "Operations", 360, 1],
  ["Support export permission", "access", "submitted", "Temporary export permission for the support backlog reconciliation.", "Nadia Cole", "Support", undefined, 0],
  ["Design review tablets", "purchase", "submitted", "Two tablets for annotating production samples during design review.", "Iris Wong", "Design", 1280, 1],
  ["Regional partner mileage", "expense", "submitted", "Mileage reimbursement for three regional partner visits.", "Mira Patel", "Partnerships", 245, 0],
  ["Procurement reporting role", "access", "submitted", "Reporting-only role for monthly procurement reconciliation.", "Sam Rivera", "Finance", undefined, 1],
  ["Warehouse safety signage", "purchase", "approved", "Updated aisle and loading-bay signage for the safety inspection.", "Amara Singh", "Warehouse", 940, 0],
  ["Customer research transcription", "expense", "approved", "Transcription for twelve recorded customer research sessions.", "Iris Wong", "Research", 510, 1],
  ["Incident archive access", "access", "approved", "Ninety-day access to the incident archive for control testing.", "Jon Bell", "Security", undefined, 0],
  ["Field kit replacement", "purchase", "approved", "Replace worn measurement tools in the north region field kit.", "Theo Grant", "Field Ops", 735, 1],
  ["Conference booth shipment", "expense", "rejected", "Expedited shipping requested after the standard booking window.", "Sam Rivera", "Marketing", 1860, 0],
  ["Production billing access", "access", "rejected", "Direct production billing access for a short-term contractor.", "Nadia Cole", "Finance", undefined, 1],
  ["Executive meeting display", "purchase", "rejected", "Dedicated display requested for a room with existing shared equipment.", "Mira Patel", "Facilities", 2200, 0],
  ["Late booking change fee", "expense", "rejected", "Airfare change fee submitted without the required trip reference.", "Theo Grant", "Client Delivery", 290, 1],
  ["Retired vendor portal role", "access", "archived", "Access request closed after the vendor portal was retired.", "Jon Bell", "Procurement", undefined, 0],
  ["Sample storage cabinets", "purchase", "archived", "Lockable cabinets installed for retained production samples.", "Iris Wong", "Quality", 1540, 1],
  ["Annual audit accommodation", "expense", "archived", "Two-night accommodation for the completed annual audit visit.", "Sam Rivera", "Finance", 610, 0],
  ["Legacy dashboard access", "access", "archived", "Read-only legacy dashboard access closed after report migration.", "Nadia Cole", "Support", undefined, 1],
] as const;

const statuses = ["draft", "submitted", "approved", "rejected", "archived"] as const;

export const requestsFixture: InternalRequest[] = specs.map((spec, index) => {
  const [title, type, status, description, requesterName, costCenter, amount, approverIndex] = spec;
  const id = objectId(0x67c000000000000000000000n + BigInt(index + 1));
  const createdAt = new Date(Date.UTC(2026, 7, 10 + index, 8, 30)).toISOString();
  const auditTrail = buildAudit(index, status, requesterName, approverFixture[approverIndex]!, createdAt);
  const updatedAt = auditTrail.at(-1)!.occurredAt;
  return {
    id,
    title,
    type,
    status,
    description,
    requesterName,
    costCenter,
    ...(amount === undefined ? {} : { amount }),
    approver: approverFixture[approverIndex]!,
    auditTrail,
    createdAt,
    updatedAt,
  };
});

function buildAudit(index: number, status: RequestStatus, requesterName: string, approver: Approver, createdAt: string): AuditEntry[] {
  const entries: AuditEntry[] = [{
    id: auditId(index, 0),
    action: "created",
    actorId: `requester-${index + 1}`,
    actorName: requesterName,
    fromStatus: null,
    toStatus: "draft",
    occurredAt: createdAt,
  }];
  if (status === "draft") return entries;
  entries.push(entry(index, 1, "submitted", "requester", requesterName, "draft", "submitted", createdAt));
  if (status === "submitted") return entries;
  const decision = status === "rejected" ? "rejected" : "approved";
  entries.push(entry(index, 2, decision, approver.id, approver.name, "submitted", decision, createdAt));
  if (status !== "archived") return entries;
  entries.push(entry(index, 3, "archived", "requester", requesterName, decision, "archived", createdAt));
  return entries;
}

function entry(index: number, offset: number, action: AuditEntry["action"], actorId: string, actorName: string, fromStatus: RequestStatus, toStatus: RequestStatus, createdAt: string): AuditEntry {
  return { id: auditId(index, offset), action, actorId, actorName, fromStatus, toStatus, occurredAt: new Date(Date.parse(createdAt) + offset * 3_600_000).toISOString() };
}

function auditId(index: number, offset: number) {
  return objectId(0x67d000000000000000000000n + BigInt(index * 4 + offset + 1));
}

function objectId(value: bigint) {
  return value.toString(16).padStart(24, "0");
}

if (new Set(requestsFixture.map((item) => item.status)).size !== statuses.length) {
  throw new Error("Request fixture must cover every lifecycle state");
}
