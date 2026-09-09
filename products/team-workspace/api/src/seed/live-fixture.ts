import type { LiveUser, Project, SharedNote } from "../live/schema.js";

const users: LiveUser[] = [
  { id: "67a000000000000000000001", name: "Ada Morgan", initials: "AM", color: "teal" },
  { id: "67a000000000000000000002", name: "Lin Chen", initials: "LC", color: "amber" },
];

const projects: Project[] = [
  {
    id: "67b000000000000000000001",
    name: "Autumn launch",
    description: "Decisions, drafts, and launch-day coordination.",
    memberships: users.map((user) => ({ userId: user.id, permission: "editor" as const, status: "active" as const })),
    createdAt: "2026-08-18T09:00:00.000Z",
  },
  {
    id: "67b000000000000000000002",
    name: "Research library",
    description: "Interview themes and durable customer context.",
    memberships: [
      { userId: users[0]!.id, permission: "editor", status: "active" },
      { userId: users[1]!.id, permission: "viewer", status: "active" },
    ],
    createdAt: "2026-08-24T11:30:00.000Z",
  },
];

const titles = ["Launch room brief", "Decision log", "Risk register", "Release message", "Interview synthesis", "Open questions", "Language patterns", "Next research round"];
const notes: SharedNote[] = titles.map((title, index) => ({
  id: `67c00000000000000000000${index + 1}`,
  projectId: projects[index < 4 ? 0 : 1]!.id,
  title,
  content: index === 0
    ? "The launch room keeps one decision record, a named owner for each risk, and a short update ready for customers."
    : `${title} collects the concrete context the team needs before the next working session.`,
  revision: 1,
  updatedBy: users[index % 2]!.id,
  updatedAt: new Date(Date.UTC(2026, 7, 26 + index, 9 + index, 15)).toISOString(),
}));

export const liveFixture = { users, projects, notes };
