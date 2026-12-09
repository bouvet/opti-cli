"use command";

import fs from "node:fs";
import { Separator, select } from "@inquirer/prompts";
import { Option } from "commander";
import program from "#cli";
import checkDotnetExists from "#core/prereq/checks/dotnet.mjs";
import { Printer } from "#core/printer.mjs";
import { docker } from "#helpers/docker.mjs";
import { searchFilesRecursive } from "#helpers/files.mjs";
import { projectConfig } from "#helpers/project-config.mjs";
import { runShellCommand } from "#helpers/shell-command.mjs";

export const printer = new Printer("watch");

const launchSettingsFileName = "launchSettings.json";

const baseCommand = program
	.command("watch")
	.description("Run dotnet watch with a specific profile from launchsettings")
	.prereq([checkDotnetExists])
	.option(
		"-p, --profile [profile]",
		"Run this launch profile, or pick one when no name is given. Bypasses the saved profile without changing it",
	)
	.addOption(
		new Option("-r --reset", "Clear the saved launch profile").conflicts([
			"profile",
		]),
	)
	.argument(
		"[dotnetArgs...]",
		"additional arguments passed directly to dotnet watch",
	)
	.action(async (/** @type {string[]} */ dotnetArgs, options) => {
		const { profile, reset } = options;

		if (reset) {
			if (!process.opti.env?.WATCH_PROFILE) {
				printer.info("No launch profile is saved. Nothing to clear");
				return;
			}

			await projectConfig.setValues({ WATCH_PROFILE: undefined });
			printer.success("Saved launch profile cleared!");
			return;
		}

		await docker.ensureDbIsRunning();

		const launchSettingsPath = await selectLaunchSettingsPath();
		const profileToRun =
			typeof profile === "string"
				? profile
				: (profile !== true && process.opti.env?.WATCH_PROFILE) ||
					(await selectProfile(launchSettingsPath));

		const useHotReload =
			!dotnetArgs.includes("--no-hot-reload") && getSavedHotReload();

		printer.group(
			printer.env({
				"Running profile": profileToRun,
				"Hot reload": useHotReload ? "on" : "off",
				...(dotnetArgs?.length
					? { "Additional args": dotnetArgs.join(" ") }
					: {}),
			}),
		);

		runProfile(
			profileToRun,
			getCmsRootPath(launchSettingsPath),
			useHotReload,
			dotnetArgs,
		);
	});

export default baseCommand;

/**
 * Finds launchSettings.json files and prompts for one when there are several.
 * @returns {Promise<string>}
 */
export async function selectLaunchSettingsPath() {
	const files = searchFilesRecursive(
		process.opti.env?.PROJECT_ROOT_PATH || process.cwd(),
		launchSettingsFileName,
		{
			relativePath: true,
		},
	);

	if (!files?.length) {
		printer.error(`Could not find file with name ${launchSettingsFileName}`);
		printer.help(
			`Are you sure there is a file named ${launchSettingsFileName} in the current working directory?`,
		);
		quit(1);
	}

	if (files.length === 1) {
		return files[0];
	}

	return select({
		message: "What launch setting do you want to use?",
		choices: files.map((file) => ({
			name: file,
			value: file,
		})),
		theme: { indexMode: "number" },
	});
}

/**
 * Prompts for a profile in the given launch settings, or picks the only one.
 * With allowNone, a "None" choice is added (resolving to null) and the prompt is always shown.
 * @param {string} launchSettingsPath
 * @param {{ message?: string, defaultProfile?: string | null, allowNone?: boolean }} [options]
 * @returns {Promise<string | null>}
 */
export async function selectProfile(
	launchSettingsPath,
	{
		message = "What profile do you want to run?",
		defaultProfile,
		allowNone = false,
	} = {},
) {
	const profiles = await readProfiles(launchSettingsPath);

	if (!profiles?.length) {
		printer.error(
			`Could not find any profiles to use with the launch setting ${launchSettingsPath}`,
		);
		quit(1);
	}

	if (profiles.length === 1 && !allowNone) {
		return profiles[0];
	}

	/** @type {Array<{ name: string, value: string | null } | Separator>} */
	const choices = profiles.map((profile) => ({
		name: profile,
		value: profile,
	}));

	if (allowNone) {
		choices.push(new Separator(), {
			name: "None (pick a profile on each run)",
			value: null,
		});
	}

	return select({
		message,
		choices,
		default: defaultProfile,
		theme: { indexMode: "number" },
	});
}

/**
 * Whether to hot reload. Hot reload is on unless explicitly turned off.
 * @returns {boolean}
 */
export function getSavedHotReload() {
	const value = /** @type {unknown} */ (process.opti.env?.WATCH_HOT_RELOAD);
	return value !== false && value !== "false";
}

const getCmsRootPath = (path) =>
	path.split("/Properties/launchSettings")[0] || process.cwd();

/**
 * @param {string} profile
 * @param {string} cmsRootPath
 * @param {boolean} hotReload
 * @param {string[]} dotnetArgs
 */
const runProfile = (profile, cmsRootPath, hotReload, dotnetArgs) => {
	const addNoHotReload = !hotReload && !dotnetArgs.includes("--no-hot-reload");

	runShellCommand(`cd ${cmsRootPath} && dotnet`, [
		"watch",
		...(addNoHotReload ? ["--no-hot-reload"] : []),
		`--launch-profile "${profile}"`,
		...dotnetArgs,
	]);
};

/**
 * @param {string} filePath
 * @returns {Promise<string[]>}
 */
const readProfiles = async (filePath) => {
	try {
		const launchSettings = await new Promise((resolve) => {
			fs.readFile(filePath, "utf8", (err, data) => {
				if (err) {
					return printer.error(err);
				}

				resolve(data);
			});
		});

		if (!launchSettings) {
			printer.error("No launchsettings found");
			quit(1);
		}

		const profiles = Object.keys(JSON.parse(launchSettings).profiles);

		if (!profiles) {
			printer.error("No profiles found in launchsettings");
			quit(1);
		}

		return profiles;
	} catch (error) {
		printer.error(error);
		quit(1);
	}
};
