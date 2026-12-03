import { loadEnvConfig } from "@next/env";
import { listFlashModels, resolveGeminiModel } from "../lib/server/gemini";
import { ApiError } from "../lib/server/errors";

loadEnvConfig(process.cwd());
async function main() {
  const models = await listFlashModels();
  console.log("Available Flash text models:");
  models.forEach((model) => console.log(`  ${model}`));
  console.log(`Selected: ${await resolveGeminiModel()}`);
}
main().catch((error: unknown) => {
  console.error(error instanceof ApiError ? `${error.code}: ${error.message}` : "Unable to inspect Gemini models.");
  process.exitCode = 1;
});
