import { mock } from "bun:test";

mock.module("@pulumi/pulumi", () => ({
  output: (v: any) => v,
  Output: {
    isInstance: () => false,
    create: (v: any) => v,
  },
  interpolate: (strings: TemplateStringsArray, ...values: any[]) =>
    String.raw({ raw: strings }, ...values),
  all: (arr: any[]) => arr,
  concat: (...args: any[]) => args.join(""),
  secret: (v: any) => v,
  Config: class {
    get(_key: string) {
      return "";
    }
    requireSecret(_key: string) {
      return "";
    }
  },
  runtime: {
    registerStackTransformation: () => {},
    setConfig: () => {},
    allConfig: () => ({}),
  },
  automation: {},
}));
