"use command";

import { confirm } from "@inquirer/prompts";
import { projectConfig } from "#helpers/project-config.mjs";
import baseCommand, {
	getSavedHotReload,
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
		const launchSettingsPath = await selectLaunchSettingsPath();
		const { WATCH_PROFILE, DEFAULT_PROFILE } = process.opti.env;
		const profile = await selectProfile(
			launchSettingsPath,
			WATCH_PROFILE || DEFAULT_PROFILE,
		);

		const hotReload = await confirm({
			message: "Enable hot reload?",
			default: getSavedHotReload(),
		});

		await projectConfig.setValues({
			WATCH_PROFILE: profile,
			WATCH_HOT_RELOAD: hotReload,
			DEFAULT_PROFILE: undefined,
		});

		printer.group(
			printer.env({
				WATCH_PROFILE: profile,
				WATCH_HOT_RELOAD: hotReload,
			}),
		);
		printer.success("Saved watch config");
	});
