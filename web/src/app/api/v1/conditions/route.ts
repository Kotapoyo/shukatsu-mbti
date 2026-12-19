import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/auth";
import { diagnosisConditions } from "@/lib/diagnosis-api";
import { allowedWriteOrigin, conditionsFromBody, jsonBody, privateNoStore, sessionUserId } from "@/lib/api-v1";

export async function GET(request: NextRequest) {
  const userId = await sessionUserId(request);
  if (!userId) return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });

  const conditions = await diagnosisConditions(userId);
  return NextResponse.json({ conditions }, { headers: privateNoStore });
}

export async function PUT(request: NextRequest) {
  if (!allowedWriteOrigin(request)) return NextResponse.json({ error: "許可されていない送信元です。" }, { status: 403 });
  const userId = await sessionUserId(request);
  if (!userId) return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });

  const conditions = conditionsFromBody(await jsonBody(request));
  if (!conditions) return NextResponse.json({ error: "希望条件が正しくありません。" }, { status: 400 });

  await db.execute(
    "INSERT INTO student_condition (user_id, work_location, minimum_monthly_salary_yen) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE work_location = VALUES(work_location), minimum_monthly_salary_yen = VALUES(minimum_monthly_salary_yen)",
    [userId, conditions.workLocation, conditions.minimumMonthlySalaryYen],
  );
  return NextResponse.json({ conditions }, { headers: privateNoStore });
}
