import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const contents = readFileSync(".env", "utf8");
function connection(name) {
  const entries = [...contents.matchAll(new RegExp(`^\\s*${name}=([^\\r\\n]*)`, "gm"))];
  if (!entries.length) throw new Error("Missing connection setting.");
  const value = entries.at(-1)[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  const url = new URL(value);
  if (!/(^|\.)supabase\.(com|co)$/.test(url.hostname)) throw new Error("Expected a Supabase connection.");
  url.searchParams.set("connect_timeout", "5");
  return url.href;
}

const clients = [];
let stage = "URL parsing";
try {
  const runtime = connection("DATABASE_URL");
  const direct = connection("DIRECT_URL");
  process.env.DIRECT_URL = direct;
  for (const [label, url] of [["Runtime", runtime], ["Migration", direct]]) {
    stage = `${label.toLowerCase()} connection`;
    const client = new PrismaClient({ datasources: { db: { url } } });
    clients.push(client);
    await client.$queryRaw`SELECT 1`;
    console.log(`${label} connection succeeded.`);
  }
  const tables = await clients[1].$queryRaw`SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`;
  const migration = await clients[1].$queryRaw`SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS present`;
  console.log(`Public tables: ${tables[0].count}. Prisma migration history present: ${migration[0].present}.`);
} catch (error) {
  const candidate = error?.errorCode || error?.code;
  const message = String(error?.message || "");
  const reason = /authentication failed|password authentication|invalid.*password/i.test(message) ? "credentials rejected"
    : /can't reach|connection refused|timed out|timeout|ENOTFOUND/i.test(message) ? "connection unavailable"
    : /invalid.*(url|connection string)|invalid port|invalid database string/i.test(message) ? "invalid connection URL"
    : /certificate|TLS|SSL/i.test(message) ? "connection negotiation failed" : "configuration or connection error";
  const code = typeof candidate === "string" && /^P\d{4}$/.test(candidate) ? candidate : reason;
  console.error(`Supabase check failed during ${stage} (${code}). No connection details were printed.`);
  process.exitCode = 1;
} finally {
  await Promise.all(clients.map(client => client.$disconnect()));
}
