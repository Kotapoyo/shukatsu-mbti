import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import mysql from "mysql2/promise";

nextEnv.loadEnvConfig(fileURLToPath(new URL("../", import.meta.url)));
const db = await mysql.createConnection({
  host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT ?? 3306),
  user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
});
try {
  await db.query(await readFile(new URL("../db/005_demo_company.sql", import.meta.url), "utf8"));
  console.log("demo_company を確認しました。");
} finally {
  await db.end();
}
