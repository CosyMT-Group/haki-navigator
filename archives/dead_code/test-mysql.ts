import mysql2 from "mysql2/promise";

async function main() {
  try {
    const c = await mysql2.createConnection(process.env.DATABASE_URL as string);
    const [rows] = await c.execute("SHOW TABLES") as any[];
    const tables = rows.map((r: any) => Object.values(r)[0] as string);
    console.log("MySQL2 OK. Table count:", tables.length);
    console.log("Tables:", tables.join(", "));
    await c.end();
  } catch(e: any) {
    console.log("MySQL2 failed:", e.message.slice(0, 120));
  }
}
main().then(() => process.exit(0)).catch(e => { console.error(e.message); process.exit(1); });
