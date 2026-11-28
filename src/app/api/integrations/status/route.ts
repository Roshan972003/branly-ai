import { NextResponse } from "next/server";

/** Which optional integrations are configured on the server. Booleans only; keys are never returned. */
export async function GET() {
  return NextResponse.json({
    gemini: !!process.env.GEMINI_API_KEY,
    perplexity: !!process.env.PERPLEXITY_API_KEY,
    hunter: !!(process.env.HUNTER_API_KEY || process.env.HUNTER_API_KEY_2),
    jina: true,
    database: !!process.env.DATABASE_URL,
    branlySyncKeyRequired: !!process.env.BRANLY_SYNC_KEY,
    authEnabled: !!process.env.APP_PASSWORD,
  });
}
