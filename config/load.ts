import * as fs from "fs";
import * as path from "path";
import { parse } from "smol-toml";
import { ConfigSchema, Config } from "./schema";

const CONFIG_FILE = path.join(__dirname, "default.toml");

function loadConfig(): Config {
    const tomlContent = fs.readFileSync(CONFIG_FILE, "utf-8");
    const parsed = parse(tomlContent);
    const validated = ConfigSchema.parse(parsed);
    return validated;
}

export const config = loadConfig();
