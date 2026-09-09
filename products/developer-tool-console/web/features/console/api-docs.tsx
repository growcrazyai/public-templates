import { PageHeader } from "@/components/shell/page-header";

type Contract = {
  openapi: string;
  info: { title: string; version: string; description?: string };
  paths: Record<
    string,
    Record<
      string,
      {
        summary?: string;
        description?: string;
        security?: Record<string, string[]>[];
        responses?: Record<
          string,
          {
            description?: string;
            content?: Record<string, { example?: unknown }>;
          }
        >;
      }
    >
  >;
  components?: {
    schemas?: Record<
      string,
      {
        properties?: Record<
          string,
          { type?: string; format?: string; $ref?: string }
        >;
      }
    >;
    securitySchemes?: Record<string, { type?: string; scheme?: string }>;
  };
};

const methods = new Set(["get", "post", "patch", "put", "delete"]);

export function ApiDocs({ contract }: { contract: Contract }) {
  const operations = Object.entries(contract.paths).flatMap(([path, value]) =>
    Object.entries(value)
      .filter(([method]) => methods.has(method))
      .map(([method, operation]) => ({
        path,
        method: method.toUpperCase(),
        ...operation,
      })),
  );
  const schemes = Object.entries(contract.components?.securitySchemes ?? {});
  return (
    <div className="space-y-9">
      <PageHeader
        eyebrow={`OpenAPI ${contract.openapi} · API release ${contract.info.version}`}
        title={contract.info.title}
        description={contract.info.description ?? ""}
      />
      <section className="border-border bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3">
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Operations</p>
          <p className="mt-2 text-3xl font-semibold">{operations.length}</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Schemas</p>
          <p className="mt-2 text-3xl font-semibold">
            {Object.keys(contract.components?.schemas ?? {}).length}
          </p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-muted-foreground text-sm">Security schemes</p>
          <p className="mt-2 text-3xl font-semibold">{schemes.length}</p>
        </div>
      </section>
      {schemes.length ? (
        <section className="border-border bg-surface rounded-xl border p-5">
          <h2 className="font-semibold">Authentication</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {schemes.map(([name, scheme]) => (
              <code
                className="bg-surface-raised rounded-lg px-3 py-2 text-sm"
                key={name}
              >
                {name} · {scheme.type} {scheme.scheme}
              </code>
            ))}
          </div>
        </section>
      ) : null}
      <section aria-labelledby="operations-heading">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold" id="operations-heading">
            Operations
          </h2>
          <p className="text-muted-foreground text-sm">
            Read from the committed contract
          </p>
        </div>
        <div className="grid gap-3">
          {operations.map((operation) => {
            const example = Object.values(operation.responses ?? {}).find(
              (response) => response.content?.["application/json"]?.example,
            )?.content?.["application/json"]?.example;
            return (
              <article
                className="border-border bg-surface rounded-xl border p-5"
                key={`${operation.method}-${operation.path}`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="bg-accent-soft text-accent-strong rounded-md px-2 py-1 font-mono text-xs font-bold">
                    {operation.method}
                  </span>
                  <code className="text-sm font-semibold">
                    {operation.path}
                  </code>
                  {operation.security?.length ? (
                    <span className="text-success ml-auto text-xs font-semibold">
                      Authenticated
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-4 font-semibold">
                  {operation.summary ?? operation.description ?? operation.path}
                </h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {Object.entries(operation.responses ?? {}).map(
                    ([status, response]) => (
                      <span
                        className="border-border rounded-full border px-2.5 py-1 text-xs"
                        key={status}
                      >
                        <b>{status}</b> {response.description}
                      </span>
                    ),
                  )}
                </div>
                {example !== undefined ? (
                  <details className="mt-4">
                    <summary className="text-accent-strong cursor-pointer text-sm font-semibold">
                      Response example
                    </summary>
                    <pre className="bg-canvas mt-3 overflow-x-auto rounded-lg p-4 text-xs leading-5">
                      <code>{JSON.stringify(example, null, 2)}</code>
                    </pre>
                  </details>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
      <section aria-labelledby="schemas-heading">
        <h2 className="text-xl font-semibold" id="schemas-heading">
          Schemas
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {Object.entries(contract.components?.schemas ?? {}).map(
            ([name, schema]) => (
              <article
                className="border-border bg-surface rounded-xl border p-5"
                key={name}
              >
                <h3 className="font-mono font-semibold">{name}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.entries(schema.properties ?? {}).map(
                    ([field, property]) => (
                      <code
                        className="bg-surface-raised rounded-md px-2 py-1 text-xs"
                        key={field}
                      >
                        {field}:{" "}
                        {property.type ??
                          property.format ??
                          (property.$ref ? "reference" : "value")}
                      </code>
                    ),
                  )}
                </div>
              </article>
            ),
          )}
        </div>
      </section>
    </div>
  );
}
