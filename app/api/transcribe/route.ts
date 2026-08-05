import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/dal";
import { transcribe } from "@/lib/asr";

// 音声のアップロードは Server Action ではなく Route Handler にする。
// Server Action の body 上限は 1MB だが、60秒の録音は圧縮しても数百KB〜1MB近くに
// なり得るため危険域。Route Handler なら Vercel Functions の上限（4.5MB〜）まで扱える。
export async function POST(request: Request): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid form data" }, { status: 400 });
  }

  const audio = formData.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "audio is required" }, { status: 400 });
  }

  const buffer = await audio.arrayBuffer();
  const result = await transcribe({ data: buffer, mimeType: audio.type || "audio/webm" });

  if (result === null) {
    return NextResponse.json(
      { error: "文字起こし機能はまだ利用できません。手入力をご利用ください。" },
      { status: 501 },
    );
  }

  return NextResponse.json({ text: result.text });
}
