import { registerHooks } from "node:module";

const generatorTypescript = import.meta.resolve("typescript-openapi");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "typescript" && context.parentURL?.includes("openapi-typescript")) {
      return { url: generatorTypescript, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
