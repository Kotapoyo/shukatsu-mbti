import { NextRequest, NextResponse } from "next/server";
import { allowedWriteOrigin, jsonBody, privateNoStore, sessionUserId } from "@/lib/api-v1";
import { isDemoCompany } from "@/lib/demo-data";
import { registeredCompanies, writeRegisteredCompanies } from "@/lib/registered-companies";

export async function GET(request: NextRequest) {
  const userId = await sessionUserId(request);
  if (!userId) return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  return NextResponse.json({ companies: await registeredCompanies(userId) }, { headers: privateNoStore });
}

export async function PUT(request: NextRequest) {
  if (!allowedWriteOrigin(request)) return NextResponse.json({ error: "許可されていない送信元です。" }, { status: 403 });
  const userId = await sessionUserId(request);
  if (!userId) return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  if (request.headers.get("x-demo-owner") !== userId) return NextResponse.json({ error: "利用者を確認してください。" }, { status: 403 });
  const companies = await jsonBody(request);
  if (!Array.isArray(companies) || !companies.every(isDemoCompany)) {
    return NextResponse.json({ error: "企業の入力内容が正しくありません。" }, { status: 400 });
  }
  await writeRegisteredCompanies(userId, companies, request.headers.get("x-demo-import") === "1");
  return NextResponse.json({ saved: true }, { headers: privateNoStore });
}
