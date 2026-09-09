export type PromptTemplate = { id: "answer" | "draft" | "plan"; label: string; instruction: string };

export const promptTemplates: PromptTemplate[] = [
  { id: "answer", label: "Answer clearly", instruction: "Answer directly, then explain the useful detail." },
  { id: "draft", label: "Draft for me", instruction: "Write a polished draft that is ready to adapt." },
  { id: "plan", label: "Make a plan", instruction: "Turn the request into a concise sequence of concrete actions." },
];

export function getPromptTemplate(id: PromptTemplate["id"]): PromptTemplate {
  return promptTemplates.find((template) => template.id === id)!;
}
