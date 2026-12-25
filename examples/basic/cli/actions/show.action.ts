import type { CommandAction } from "@cyberselab/command/command";
import { loadCommandConfig } from "@cyberselab/command/config";
import { configOptions } from "../../core/config.js";

export const showAction: CommandAction<{ uppercase?: boolean }> = async ({ command, options, args }) => {
  const config = await loadCommandConfig(command, configOptions);
  const label = String(args[0]);
  console.log(JSON.stringify({ label: options.uppercase ? label.toUpperCase() : label, ...config }));
};
