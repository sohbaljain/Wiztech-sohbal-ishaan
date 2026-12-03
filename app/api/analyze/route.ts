import { errorResponse, jsonResponse } from "../../../lib/server/errors";
import { analyzeFraud } from "../../../lib/server/fraud-analysis";
import { readJsonBody, validateAnalyzeRequest } from "../../../lib/server/validation";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  try {
    const transactions = validateAnalyzeRequest(await readJsonBody(request));
    return jsonResponse(await analyzeFraud(transactions));
  } catch (error) { return errorResponse(error); }
}
