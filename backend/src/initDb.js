import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { config } from "./config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(__dirname, "../../database/schema.sql");
const SEED_PATH = path.resolve(__dirname, "../../database/seed.sql");

export async function runMysqlSetup() {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
  const seedSql = fs.readFileSync(SEED_PATH, "utf8");

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });

  try {
    await conn.query(schemaSql);
    await conn.query(seedSql);

    // Ensure demo user password hash matches "demo1234"
    const demoHash = await bcrypt.hash("demo1234", 10);
    await conn.query(
      `UPDATE \`${config.db.database}\`.users SET password_hash = ? WHERE email = 'demo@careerai.dev'`,
      [demoHash]
    );

    const [tables] = await conn.query(`SHOW TABLES FROM \`${config.db.database}\``);
    return tables.map((row) => Object.values(row)[0]);
  } finally {
    await conn.end();
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  runMysqlSetup()
    .then((tables) => {
      console.log(`MySQL database '${config.db.database}' and ${tables.length} tables are ready:`);
      console.log(tables.join(", "));
    })
    .catch((err) => {
      console.error(`MySQL setup failed (${err.code || err.message}).`);
      console.error(
        `Check that MySQL Server is running at ${config.db.host}:${config.db.port} and verify credentials in backend/.env.`
      );
      process.exit(1);
    });
}
