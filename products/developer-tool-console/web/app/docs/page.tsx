import contract from "@/contracts/api.openapi.json";
import { ApiDocs } from "@/features/console/api-docs";

export default function DocsPage() {
  return <ApiDocs contract={contract as never} />;
}
