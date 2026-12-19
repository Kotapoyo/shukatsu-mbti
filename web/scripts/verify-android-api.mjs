import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import nextEnv from "@next/env";
import mysql from "mysql2/promise";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
nextEnv.loadEnvConfig(webRoot);
const baseUrl = process.env.BETTER_AUTH_URL;
if (!baseUrl) throw new Error("BETTER_AUTH_URL を設定してください。");

const emails = [0, 1].map(() => `android-api-${randomUUID()}@example.com`);
const password = randomBytes(24).toString("base64url");
const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT ?? "3306"),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
});

async function request(pathname, { method = "GET", token, cookie, headers, body } = {}) {
  const response = await fetch(new URL(pathname, baseUrl), {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(!token ? { origin: baseUrl } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  return { response, data: response.headers.get("content-type")?.includes("application/json") ? JSON.parse(text) : text };
}

async function signUp(email) {
  const { response, data } = await request("/api/auth/sign-up/email", {
    method: "POST", body: { name: "デモ学生", email, password },
  });
  assert.equal(response.status, 200, `登録HTTP ${response.status}`);
  const token = response.headers.get("set-auth-token");
  assert.ok(token, "Bearerトークンがありません。");
  const cookie = response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  assert.ok(cookie, "Cookieセッションがありません。");
  return { token, cookie, userId: data.user.id };
}

async function compareClients(account, answers, expected) {
  const path = "/api/v1/diagnoses";
  const android = await request(path, { method: "POST", token: account.token, body: { answers } });
  assert.equal(android.response.status, 201);
  const web = await request(path, {
    method: "POST", cookie: account.cookie, headers: { "x-demo-owner": account.userId },
    body: { answers, preview: true },
  });
  assert.equal(web.response.status, 200);
  assert.deepEqual(web.data.recommendations, android.data.recommendations);
  assert.deepEqual(android.data.recommendations.map(({ id, difference, reasons }) => [id, difference, reasons]), expected);
  const latest = await request(path + "/latest", { token: account.token });
  assert.deepEqual(latest.data.diagnosis, android.data);
  return android.data;
}

try {
  const questionsResult = await request("/api/v1/questions");
  assert.equal(questionsResult.response.status, 200);
  assert.equal(questionsResult.data.questions.length, 12);
  assert.equal((await request("/api/v1/conditions")).response.status, 401);
  assert.equal((await request("/api/v1/conditions", { token: "invalid-token" })).response.status, 401);

  const first = await signUp(emails[0]);
  const second = await signUp(emails[1]);
  const firstToken = first.token;
  const secondToken = second.token;
  const conditions = { workLocation: "東京都", minimumMonthlySalaryYen: 250000 };
  assert.equal((await request("/api/v1/conditions", { method: "PUT", token: firstToken, body: conditions })).response.status, 200);
  assert.deepEqual((await request("/api/v1/conditions", { token: firstToken })).data.conditions, conditions);
  assert.equal((await request("/api/v1/conditions", { token: secondToken })).data.conditions, null);

  assert.equal((await request("/api/v1/profile")).response.status, 401);
  const emptyProfile = await request("/api/v1/profile", { token: firstToken });
  assert.equal(emptyProfile.data.profile, null);
  assert.ok(emptyProfile.data.options.prefectures.includes("東京都"));
  assert.ok(emptyProfile.data.options.schoolTypes.includes("専門学校"));
  const profile = {
    graduationYear: 2028, schoolType: "専門学校", age: 20,
    schoolName: "架空デモ専門学校", major: "情報技術", gender: null, hobbies: "読書",
    workLocation: "東京都", minimumMonthlySalaryYen: 240000,
  };
  assert.equal((await request("/api/v1/profile", { method: "PUT", token: firstToken,
    body: { ...profile, graduationYear: 1900 } })).response.status, 400);
  assert.equal((await request("/api/v1/profile", { method: "PUT", token: firstToken,
    body: { ...profile, schoolType: "架空" } })).response.status, 400);
  assert.equal((await request("/api/v1/profile", { method: "PUT", token: firstToken, body: profile })).response.status, 200);
  assert.deepEqual((await request("/api/v1/profile", { token: firstToken })).data.profile, profile);
  assert.equal((await request("/api/v1/profile", { token: secondToken })).data.profile, null);
  assert.deepEqual((await request("/api/v1/conditions", { token: firstToken })).data.conditions,
    { workLocation: profile.workLocation, minimumMonthlySalaryYen: profile.minimumMonthlySalaryYen });

  const answers = Object.fromEntries(questionsResult.data.questions.map((question) => [question.id, 3]));
  assert.equal((await request("/api/v1/diagnoses", { method: "POST", token: firstToken, body: { answers: { ...answers, training: 6 } } })).response.status, 400);
  const created = await request("/api/v1/diagnoses", { method: "POST", token: firstToken, body: { answers } });
  assert.equal(created.response.status, 201);
  assert.ok(created.data.diagnosisId);
  assert.ok(Array.isArray(created.data.recommendations));
  assert.equal((await request(`/api/v1/diagnoses/${created.data.diagnosisId}`, { token: firstToken })).response.status, 200);
  assert.equal((await request(`/api/v1/diagnoses/${created.data.diagnosisId}`, { token: secondToken })).response.status, 404);
  assert.equal((await request("/api/v1/diagnoses/latest", { token: firstToken })).data.diagnosis.diagnosisId, created.data.diagnosisId);
  assert.equal((await request("/api/v1/diagnoses/latest", { token: secondToken })).data.diagnosis, null);

  const recommendedId = created.data.recommendations[0]?.id;
  assert.ok(recommendedId, "詳細・保存の検証に必要な提案がありません。");
  const detailPath = `/api/v1/diagnoses/${created.data.diagnosisId}/companies/${recommendedId}`;
  const detail = await request(detailPath, { token: firstToken });
  assert.equal(detail.response.status, 200);
  assert.equal(detail.data.company.id, recommendedId);
  assert.deepEqual(detail.data.company.reasons, created.data.recommendations[0].reasons);
  assert.equal(detail.data.company.sourceUrl, null);
  assert.equal(detail.data.company.verifiedAt, null);
  assert.equal(detail.data.company.applicationUrl, null);
  assert.equal((await request(detailPath, { token: secondToken })).response.status, 404);
  assert.equal((await request(`/api/v1/diagnoses/${created.data.diagnosisId}/companies/sample-closed`, { token: firstToken })).response.status, 404);

  assert.deepEqual((await request("/api/v1/saved-companies", { token: firstToken })).data.companies, []);
  assert.equal((await request("/api/v1/saved-companies", { method: "POST", token: firstToken,
    body: { diagnosisId: created.data.diagnosisId, companyId: "sample-closed" } })).response.status, 404);
  assert.equal((await request("/api/v1/saved-companies", { method: "POST", token: secondToken,
    body: { diagnosisId: created.data.diagnosisId, companyId: recommendedId } })).response.status, 404);
  const saved = await request("/api/v1/saved-companies", { method: "POST", token: firstToken,
    body: { diagnosisId: created.data.diagnosisId, companyId: recommendedId } });
  assert.equal(saved.response.status, 200);
  assert.deepEqual((await request("/api/v1/saved-companies", { token: firstToken })).data.companies,
    [{ id: recommendedId, name: created.data.recommendations[0].name, diagnosisId: created.data.diagnosisId }]);
  assert.deepEqual((await request("/api/v1/saved-companies", { token: secondToken })).data.companies, []);
  assert.equal((await request(`/api/v1/saved-companies/${recommendedId}`, { token: firstToken })).response.status, 200);
  assert.equal((await request(`/api/v1/saved-companies/${recommendedId}`, { token: secondToken })).response.status, 404);
  await connection.execute(
    "UPDATE saved_company AS saved JOIN user AS account ON account.id = saved.user_id SET saved.diagnosis_id = NULL WHERE account.email = ? AND saved.company_id = ?",
    [emails[0], recommendedId],
  );
  const legacySaved = await request("/api/v1/saved-companies", { token: firstToken });
  assert.equal(legacySaved.data.companies[0].diagnosisId, null);
  const legacyDetail = await request(`/api/v1/saved-companies/${recommendedId}`, { token: firstToken });
  assert.deepEqual(legacyDetail.data.company.reasons, []);

  assert.equal((await request("/api/v1/conditions", { method: "PUT", token: firstToken, body: { ...conditions, minimumMonthlySalaryYen: 10_000_000 } })).response.status, 200);
  const empty = await request("/api/v1/diagnoses", { method: "POST", token: firstToken, body: { answers } });
  assert.equal(empty.response.status, 201);
  assert.deepEqual(empty.data.recommendations, []);

  await compareClients(first, answers, []);
  const baseline = [
    ["sample-manufacturing", 10, ["研修の重視度が近い", "チームで働く好みが近い"]],
    ["sample-tech", 15, ["キャリアの広げ方が近い", "チームで働く好みが近い"]],
  ];
  await compareClients(second, answers, baseline);
  const serviceAnswers = {
    "work-style": 4, commute: 1, training: 4, teamwork: 5, remote: 1, relocation: 5, motivation: 5,
    "night-shift": 4, "customer-contact": 5, autonomy: 2, "work-variety": 3, "career-breadth": 5,
  };
  await compareClients(second, serviceAnswers, [
    ["sample-service", 0, ["仕事内容の好みが近い", "研修の重視度が近い"]],
    ["sample-manufacturing", 20, ["リモート勤務の希望が近い", "仕事内容の好みが近い"]],
  ]);
  const guest = await request("/api/v1/diagnoses", { method: "POST", body: { answers, preview: true } });
  assert.equal(guest.response.status, 200);
  assert.deepEqual(guest.data.recommendations.map(({ id }) => id), baseline.map(([id]) => id));
  assert.equal((await request("/api/v1/diagnoses", { method: "POST", body: { answers } })).response.status, 401);

  const headers = { "x-demo-owner": first.userId };
  const put = (resource, body, extraHeaders) => request("/api/v1/" + resource, {
    method: "PUT", cookie: first.cookie, headers: { ...headers, ...extraHeaders }, body,
  });
  assert.equal((await put("profile", profile)).response.status, 200);
  assert.equal((await put("profile", { ...profile, workLocation: "大阪府" }, { "x-demo-import": "1" })).response.status, 200);
  await compareClients(first, answers, [baseline[1]]);
  const registered = {
    id: "demo-first", name: "先に登録した企業", location: "東京都", monthlySalaryYen: 250000,
    industry: null, description: null, holidays: null, plannedHires: null, workStyle: null, benefits: null,
    applicationUrl: null, sourceUrl: null, verifiedAt: null, recruitingGraduates: true, ratings: answers,
  };
  const companies = [registered, { ...registered, id: "demo-second", name: "後に登録した企業" }];
  assert.equal((await put("demo-companies", companies, { "x-demo-import": "1" })).response.status, 200);
  const changed = { ...registered, name: "更新済み企業" };
  assert.equal((await put("demo-companies", [changed])).response.status, 200);
  assert.equal((await put("demo-companies", companies, { "x-demo-import": "1" })).response.status, 200);
  const tie = companies.map(({ id }) => [id, 0, ["仕事内容の好みが近い", "研修の重視度が近い"]]);
  const shared = await compareClients(first, { ...answers, commute: 5 }, tie);
  assert.equal(shared.recommendations[0].name, changed.name);
  const companyDetail = await request(`/api/v1/diagnoses/${shared.diagnosisId}/companies/${registered.id}`, { token: firstToken });
  assert.equal(companyDetail.response.status, 200);
  assert.deepEqual(companyDetail.data.company.reasons, tie[0][2]);
  assert.equal((await request("/api/v1/saved-companies", {
    method: "POST", token: firstToken, body: { diagnosisId: shared.diagnosisId, companyId: registered.id },
  })).response.status, 200);
  assert.ok((await request("/api/saved-companies", { cookie: first.cookie })).data.companies.some(({ id }) => id === registered.id));
  await compareClients(second, answers, baseline);
  assert.deepEqual((await request(`/api/v1/diagnoses/${created.data.diagnosisId}`, { token: firstToken })).data, created.data);
  assert.equal((await request("/api/auth/sign-out", { method: "POST", token: firstToken, body: {} })).response.status, 200);
  assert.equal((await request("/api/v1/conditions", { token: firstToken })).response.status, 401);
  console.log("Web・AndroidのAPI経路で順位・点差・理由の一致、登録企業の同点順、0社、本人分離、既存診断の保持を確認しました。");
} finally {
  await connection.execute("DELETE FROM user WHERE email IN (?, ?)", emails);
  await connection.end();
}
