export const runtimeEnv = {
  port: Number(process.env.PORT ?? 4321),
} as const;
