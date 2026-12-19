import { loadDemoCompanies, loadDemoProfile, type DemoCompany, type DemoProfile } from "./demo-data";

type Resource = "profile" | "demo-companies";

export async function saveDemoResource(userId: string, resource: Resource, value: DemoProfile | DemoCompany[], importOnly = false) {
  const response = await fetch(`/api/v1/${resource}`, {
    method: "PUT",
    headers: {
      "content-type": "application/json", "x-demo-owner": userId,
      ...(importOnly ? { "x-demo-import": "1" } : {}),
    },
    body: JSON.stringify(value),
  });
  if (!response.ok) throw new Error("デモデータを保存できませんでした。");
}

// 旧ブラウザーのデータは残し、サーバーに存在しないレコードだけを取り込む。
export async function importDemoResource(userId: string, resource: Resource) {
  const storage = window.localStorage;
  const marker = `company-mbti-demo:${encodeURIComponent(userId)}:imported:${resource}`;
  if (storage.getItem(marker)) return;
  const value = resource === "profile" ? loadDemoProfile(storage, userId) : loadDemoCompanies(storage, userId);
  if (value === null || (Array.isArray(value) && !value.length)) return;
  await saveDemoResource(userId, resource, value, true);
  storage.setItem(marker, "1");
}

export async function loadRegisteredCompanies(userId: string): Promise<DemoCompany[]> {
  await importDemoResource(userId, "demo-companies");
  const response = await fetch("/api/v1/demo-companies", { cache: "no-store" });
  if (!response.ok) throw new Error("登録企業を読み込めませんでした。");
  return (await response.json()).companies;
}
