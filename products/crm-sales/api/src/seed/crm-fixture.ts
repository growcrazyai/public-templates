import type { Activity } from "../activities/schema.js";
import type { Company } from "../companies/schema.js";
import type { Contact } from "../contacts/schema.js";
import type { Deal, DealStage } from "../deals/schema.js";

const companySpecs = [
  ["Harbor & Pine", "harborpine.test", "Retail", 84, "Mumbai"], ["Northline Foods", "northline.test", "Food", 230, "Delhi"],
  ["Lumen Freight", "lumenfreight.test", "Logistics", 145, "Pune"], ["Cedar Health", "cedarhealth.test", "Healthcare", 410, "Bengaluru"],
  ["Morrow Studio", "morrowstudio.test", "Design", 38, "Kochi"], ["Fieldstone Energy", "fieldstone.test", "Energy", 520, "Chennai"],
  ["Bluebird Learning", "bluebirdlearning.test", "Education", 96, "Hyderabad"], ["Atlas Components", "atlascomponents.test", "Manufacturing", 760, "Ahmedabad"],
  ["Juniper Finance", "juniperfinance.test", "Financial services", 310, "Gurugram"], ["Openwater Labs", "openwater.test", "Software", 62, "Bengaluru"],
] as const;

export const companies: Company[] = companySpecs.map(([name, domain, industry, employeeCount, city], index) => ({
  id: objectId(0x67e000000000000000000000n + BigInt(index + 1)), name, domain, industry, employeeCount, city,
  createdAt: date(2026, 5, 4 + index), updatedAt: date(2026, 8, 1 + (index % 3)),
}));

const contactNames = ["Asha Mehta", "Ben Carter", "Carla Ruiz", "Dev Malhotra", "Elena Park", "Farah Khan", "Gabe Lewis", "Hana Ito", "Ishan Rao", "Julia Moss", "Kareem Ali", "Lina Das", "Mateo Silva", "Nora Evans", "Omar Shah", "Priya Nair", "Quinn Baker", "Rhea Bose", "Sahil Kapoor", "Tara Young", "Uma Menon", "Vikram Sen", "Willa Price", "Yusuf Ahmed"];
const titles = ["Operations Director", "Procurement Lead", "Finance Manager", "IT Administrator", "Customer Experience Lead", "Programme Director"];

export const contacts: Contact[] = contactNames.map((name, index) => {
  const company = companies[index % companies.length]!;
  return {
    id: objectId(0x67f000000000000000000000n + BigInt(index + 1)), name,
    email: `${name.toLocaleLowerCase().replaceAll(" ", ".")}@${company.domain}`, title: titles[index % titles.length]!,
    phone: `+91 80 5555 ${String(1100 + index)}`, companyId: company.id, companyName: company.name,
    ownerName: index % 2 ? "Avery Stone" : "Morgan Lee", createdAt: date(2026, 5, 3 + (index % 20)), updatedAt: date(2026, 8, 1 + (index % 3)),
  };
});

const dealSpecs: Array<[string, DealStage, number, number]> = [
  ["Store operations rollout", "lead", 18000, 0], ["Cold-chain visibility", "lead", 42000, 1], ["Freight exception pilot", "lead", 26500, 2],
  ["Clinic intake renewal", "qualified", 54000, 3], ["Studio resource planning", "qualified", 14500, 4], ["Field service expansion", "qualified", 78000, 5],
  ["Learning network launch", "proposal", 33500, 6], ["Supplier quality workspace", "proposal", 92000, 7], ["Risk reporting programme", "proposal", 61000, 8],
  ["Developer workflow seats", "won", 24000, 9], ["Regional inventory planning", "won", 47500, 0], ["Distribution handoff", "won", 38500, 1],
  ["Route analytics evaluation", "lost", 29000, 2], ["Patient scheduling review", "lost", 67000, 3], ["Creative approvals trial", "lost", 12000, 4],
];

export const deals: Deal[] = dealSpecs.map(([name, stage, value, companyIndex], index) => {
  const company = companies[companyIndex]!;
  const contact = contacts.find((item) => item.companyId === company.id)!;
  return {
    id: objectId(0x68a000000000000000000000n + BigInt(index + 1)), name, companyId: company.id, companyName: company.name,
    contactId: contact.id, contactName: contact.name, ownerName: index % 2 ? "Morgan Lee" : "Avery Stone", stage, value,
    expectedClose: `2026-${String(9 + (index % 3)).padStart(2, "0")}-${String(8 + index).padStart(2, "0")}`,
    createdAt: date(2026, 5, 8 + index), updatedAt: date(2026, 8, 1 + (index % 3), 9 + (index % 7)),
  };
});

export const activities: Activity[] = Array.from({ length: 40 }, (_, index) => {
  const recordType = index < 15 ? "deal" : index < 30 ? "contact" : "company";
  const record = recordType === "deal" ? deals[index % deals.length]! : recordType === "contact" ? contacts[index % contacts.length]! : companies[index % companies.length]!;
  const kind = (["call", "email", "note"] as const)[index % 3]!;
  const summaries = {
    call: `Reviewed ${record.name} priorities and confirmed the next conversation.`,
    email: `Sent ${record.name} a concise recap with owners and dates.`,
    note: `Recorded new context for ${record.name} before the next pipeline review.`,
  };
  const monthOffset = Math.floor(index / 14);
  return {
    id: objectId(0x68b000000000000000000000n + BigInt(index + 1)), recordType, recordId: record.id, kind,
    summary: summaries[kind], actorName: index % 2 ? "Morgan Lee" : "Avery Stone",
    occurredAt: date(2026, 6 + monthOffset, 2 + (index % 14), 10 + (index % 6)),
  };
});

export const crmFixture = { companies, contacts, deals, activities };

function objectId(value: bigint) { return value.toString(16).padStart(24, "0"); }
function date(year: number, month: number, day: number, hour = 9) { return new Date(Date.UTC(year, month - 1, day, hour)).toISOString(); }
