"use command";

import { Separator, select } from "@inquirer/prompts";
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
		const profile = await selectProfile(launchSettingsPath, {
			message: "What profile should opti watch run?",
			defaultProfile: process.opti.env?.WATCH_PROFILE || null,
			allowNone: true,
		});

		const savedHotReload = process.opti.env?.WATCH_HOT_RELOAD;

		/** @type {boolean | ""} */
		const hotReload = await select({
			message: "Should opti watch use hot reload?",
			choices: [
				{ name: "On", value: true },
				{ name: "Off", value: false },
				new Separator(),
				{ name: "None (use the default, which is on)", value: "" },
			],
			default:
				savedHotReload === undefined || savedHotReload === ""
					? ""
					: getSavedHotReload(),
			theme: { indexMode: "number" },
		});

		await projectConfig.setValues({
			WATCH_PROFILE: profile ?? "",
			WATCH_HOT_RELOAD: hotReload,
		});

		printer.group(
			printer.env({
				WATCH_PROFILE: profile ?? "none",
				WATCH_HOT_RELOAD: hotReload === "" ? "none" : hotReload,
			}),
		);
		printer.success("Saved watch config");
	});
