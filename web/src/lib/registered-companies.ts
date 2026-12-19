import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/auth";
import { isDemoCompany, type DemoCompany } from "@/lib/demo-data";
import { dummyCompanies } from "@/app/diagnosis/recommendations";

export async function diagnosisCompanies(userId: string | null) {
  return userId ? [...dummyCompanies, ...await registeredCompanies(userId)] : dummyCompanies;
}

export async function registeredCompanies(userId: string): Promise<DemoCompany[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    "SELECT company_json FROM demo_company WHERE user_id = ? ORDER BY registration_order", [userId],
  );
  return rows.map((row) => {
    const company: unknown = JSON.parse(row.company_json);
    if (!isDemoCompany(company)) throw new Error("登録企業の保存形式が正しくありません。");
    return company;
  });
}

export async function writeRegisteredCompanies(userId: string, companies: DemoCompany[], importOnly: boolean) {
  if (!companies.length) return;
  const values = companies.map(() => "(?, ?, ?)").join(", ");
  const update = importOnly ? "company_id = company_id" : "company_json = VALUES(company_json)";
  await db.execute(
    `INSERT INTO demo_company (user_id, company_id, company_json) VALUES ${values} ON DUPLICATE KEY UPDATE ${update}`,
    companies.flatMap((company) => [userId, company.id, JSON.stringify(company)]),
  );
}
