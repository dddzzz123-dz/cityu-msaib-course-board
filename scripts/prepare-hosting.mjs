import { copyFileSync, existsSync, mkdirSync } from "node:fs";

mkdirSync("dist/.openai", { recursive: true });
copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
if (!existsSync("dist/server/index.js")) {
  throw new Error("Vinext did not create dist/server/index.js.");
}
console.log("Added Sites metadata to dist/.openai/hosting.json");
