"use command";

import { projectConfig } from "#helpers/project-config.mjs";
import { Separator, select } from "#helpers/prompts.mjs";
import baseCommand, {
	getSavedHotReloadSetting,
	printer,
	selectLaunchSettingsPath,
	selectProfile,
} from "./watch.mjs";

baseCommand
	.command("config")
	.description(
		"Choose the launch profile and hot reload setting for opti watch",
	)
	.action(async () => {
		const { WATCH_PROFILE, DEFAULT_PROFILE } = process.opti.env;

		const launchSettingsPath = await selectLaunchSettingsPath();
		const profile = await selectProfile(launchSettingsPath, {
			message: "What profile should opti watch run?",
			defaultProfile: WATCH_PROFILE || DEFAULT_PROFILE || null,
			allowNone: true,
		});

		/** @type {boolean | null} */
		const hotReload = await select({
			message: "Should opti watch use hot reload?",
			choices: [
				{ name: "On", value: true },
				{ name: "Off", value: false },
				new Separator(),
				{ name: "None (use the default, which is on)", value: null },
			],
			default: getSavedHotReloadSetting(),
		});

		await projectConfig.setValues({
			WATCH_PROFILE: profile ?? undefined,
			WATCH_HOT_RELOAD: hotReload ?? undefined,
			DEFAULT_PROFILE: undefined,
		});

		printer.group(
			printer.env({
				WATCH_PROFILE: profile ?? "none",
				WATCH_HOT_RELOAD: hotReload ?? "none",
			}),
		);
		printer.success("Saved watch config");
	});
