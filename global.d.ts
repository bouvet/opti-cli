declare global {
	var quit: typeof process.exit;

	interface ProjectConfig {
		PROJECT_NAME: string;
		BACPAC_PATH: string;
		DB_NAME: string;
		DB_CONTAINER_NAME: string;
		DB_PORT: string;
		CONNECTION_STRING: string;
		PROJECT_ROOT_PATH: string;
		OPTI_FOLDER: string;
		WATCH_PROFILE?: string;
		WATCH_HOT_RELOAD?: boolean;
		/** @deprecated use WATCH_PROFILE */
		DEFAULT_PROFILE?: string;
	}

	namespace NodeJS {
		interface Process {
			opti: {
				env: ProjectConfig;
				skipConfigSetup: boolean;
				constants: {
					defaultDBPort: number;
				};
			};
		}
	}
}

export {};
