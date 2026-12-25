import { expect, test } from "bun:test";
import { resolve } from "node:path";
import { readSetConfig } from "@cyberselab/config/flags";
import { loadConfig } from "@cyberselab/config/load";
import { ZodError } from "zod";
import { configOptions, configSchema } from "../../core/config.js";

const example = {
  ...configOptions,
  file: { path: resolve(import.meta.dir, "../../server.toml") },
  dotenv: false,
};

test("uses local defaults when no fields are supplied", () => {
  expect(configSchema.parse({})).toEqual({ host: "127.0.0.1", port: 3000 });
});

test("environment overrides TOML and --set overrides environment", async () => {
  const environment = { EXAMPLE__SERVER__PORT: "4100" };
  const file = await loadConfig({ ...example, environment: {} });
  const env = await loadConfig({ ...example, environment });
  const cli = await loadConfig({ ...example, environment, flags: readSetConfig(["port=4200"]) });

  expect(file.port).toBe(8080);
  expect(env.port).toBe(4100);
  expect(cli.port).toBe(4200);
});

test.each(["0", "65536", "1.5", "invalid"])("rejects invalid port %s", async (port) => {
  await expect(loadConfig({
    ...example,
    environment: { EXAMPLE__SERVER__PORT: port },
  })).rejects.toBeInstanceOf(ZodError);
});
