import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/auth";
import { allowedWriteOrigin, answersFromBody, jsonBody, privateNoStore, sessionUserId } from "@/lib/api-v1";
import { recommendCompanies } from "@/app/diagnosis/recommendations";
import { diagnosisCompanies } from "@/lib/registered-companies";
import { diagnosisConditions } from "@/lib/diagnosis-api";

export async function POST(request: NextRequest) {
  if (!allowedWriteOrigin(request)) return NextResponse.json({ error: "許可されていない送信元です。" }, { status: 403 });
  const userId = await sessionUserId(request);
  const body = await jsonBody(request);
  const preview = body !== null && typeof body === "object" && "preview" in body && body.preview === true;
  if (!userId && !preview) return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  const owner = request.headers.get("x-demo-owner");
  if (owner !== null && owner !== userId) return NextResponse.json({ error: "利用者を確認してください。" }, { status: 403 });

  const answers = answersFromBody(body);
  if (!answers) return NextResponse.json({ error: "診断回答が正しくありません。" }, { status: 400 });

  const [conditions, companies] = await Promise.all([diagnosisConditions(userId), diagnosisCompanies(userId)]);
  const recommendations = recommendCompanies(answers, companies, conditions);
  if (preview) return NextResponse.json({ recommendations, conditions }, { headers: privateNoStore });
  const diagnosisId = randomUUID();
  await db.execute(
    "INSERT INTO diagnosis (id, user_id, answers_json, recommendations_json) VALUES (?, ?, ?, ?)",
    [diagnosisId, userId, JSON.stringify(answers), JSON.stringify(recommendations)],
  );
  return NextResponse.json({ diagnosisId, recommendations }, { status: 201, headers: privateNoStore });
}
