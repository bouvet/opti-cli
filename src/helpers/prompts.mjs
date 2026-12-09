import { select as inquirerSelect, Separator } from "@inquirer/prompts";

export { Separator };

/**
 * Inquirer select with numbered choices. Typing a number moves to that choice, enter confirms.
 * @template Value
 * @param {Parameters<typeof inquirerSelect<Value>>[0]} config
 * @returns {Promise<Value>}
 */
export function select(config) {
	return inquirerSelect({
		...config,
		theme: { indexMode: "number", ...config.theme },
	});
}
