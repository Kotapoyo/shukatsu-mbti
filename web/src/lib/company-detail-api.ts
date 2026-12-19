import { dummyCompanies } from "@/app/diagnosis/recommendations";
import { companyDetailFields } from "@/lib/demo-data";
import { registeredCompanies } from "@/lib/registered-companies";

export async function demoCompanyDetail(userId: string, companyId: string, reasons: string[], difference: number | null, name?: string) {
  const registered = companyId.startsWith("demo-")
    ? (await registeredCompanies(userId)).find((item) => item.id === companyId)
    : undefined;
  const company = registered ?? dummyCompanies.find((item) => item.id === companyId);
  if (!company) return null;
  return {
    id: company.id,
    name: name ?? company.name,
    location: company.location ?? null,
    monthlySalaryYen: company.monthlySalaryYen ?? null,
    difference,
    reasons,
    details: Object.fromEntries(companyDetailFields.map(([field]) => [field, registered?.[field] ?? null])),
    sourceUrl: registered?.sourceUrl ?? null,
    verifiedAt: null,
    applicationUrl: registered?.applicationUrl ?? null,
  };
}
