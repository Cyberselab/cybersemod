import { z } from "zod";

export const configSchema = z.object({
  host: z.string().default("127.0.0.1"),
  port: z.coerce.number().int().min(1).max(65535).default(3000),
});

export const configOptions = {
  appName: "@example/server",
  schema: configSchema,
  file: { required: false },
};
