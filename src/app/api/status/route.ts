import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { isGeminiConfigured, isJinaConfigured } from "@/lib/embeddings";
import { isGoogleDriveConfigured } from "@/lib/google-drive";
import { DEMO_ITEMS } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseReady = isSupabaseConfigured();
  const geminiReady = isGeminiConfigured();
  const driveReady = isGoogleDriveConfigured();
  const jinaReady = isJinaConfigured();

  const isLive = supabaseReady && geminiReady;
  let totalFiles = DEMO_ITEMS.length;

  if (supabaseReady) {
    try {
      const supabase = getSupabaseAdmin();
      const { count } = await supabase
        .from("drive_files")
        .select("*", { count: "exact", head: true });
      totalFiles = count ?? 0;
    } catch {
      totalFiles = 0;
    }
  }

  return NextResponse.json({
    mode: isLive ? "live" : "demo",
    totalFiles,
    services: {
      supabase: supabaseReady,
      gemini: geminiReady,
      googleDrive: driveReady,
      jinaClip: jinaReady,
    },
  });
}
