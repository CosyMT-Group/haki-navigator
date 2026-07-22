#!/usr/bin/env python3
"""
Deploy each SQL statement individually to Supabase.
Skips statements that fail (logs them).
Uses the split_sql_statements module.
"""
import sys, os, json, subprocess, re, glob
sys.path.insert(0, os.path.dirname(__file__))
from split_sql_statements import split_sql

PROJECT_ID = "lgrcqxsclmxgytifyrew"
CLEAN_DIR = "/home/ubuntu/haki-navigator/supabase/migrations/clean"

def make_idempotent(sql):
    sql = re.sub(r'\bCREATE TABLE (?!IF NOT EXISTS)', 'CREATE TABLE IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE TYPE (?!IF NOT EXISTS)', 'CREATE TYPE IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE INDEX (?!IF NOT EXISTS|CONCURRENTLY IF NOT EXISTS)', 'CREATE INDEX IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE UNIQUE INDEX (?!IF NOT EXISTS)', 'CREATE UNIQUE INDEX IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE SCHEMA (?!IF NOT EXISTS)', 'CREATE SCHEMA IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE SEQUENCE (?!IF NOT EXISTS)', 'CREATE SEQUENCE IF NOT EXISTS ', sql)
    return sql

def is_sql_statement(stmt):
    """Check if a statement looks like valid SQL (not prose)."""
    stripped = stmt.strip()
    if not stripped or stripped.startswith('--'):
        return False
    # Must start with a SQL keyword
    return bool(re.match(
        r'^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|GRANT|REVOKE|SET|BEGIN|COMMIT|ROLLBACK|DO|CALL|COMMENT|TRUNCATE|COPY|ANALYZE|VACUUM|REFRESH|REINDEX|CLUSTER|CHECKPOINT|DISCARD|LOAD|RESET|SHOW|PREPARE|DEALLOCATE|DECLARE|FETCH|MOVE|CLOSE|OPEN|NOTIFY|LISTEN|UNLISTEN|LOCK|MERGE|EXECUTE|EXPLAIN|WITH)',
        stripped, re.IGNORECASE
    ))

def deploy_stmt(stmt, tmp_path="/tmp/stmt.json"):
    payload = {"project_id": PROJECT_ID, "query": stmt}
    with open(tmp_path, "w") as f:
        json.dump(payload, f)
    result = subprocess.run(
        ["manus-mcp-cli", "tool", "call", "execute_sql", "--server", "supabase", "--input-file", tmp_path],
        capture_output=True, text=True, timeout=60
    )
    out = result.stdout + result.stderr
    if '"error"' in out.lower():
        m = re.search(r'ERROR:[^\n\\]*', out)
        err = m.group(0)[:150] if m else out[:150]
        return False, err
    return True, "OK"

# Deployment order: 0031 first (schema_registry_entries), then 0003 (provenance_records), then rest
files = sorted(glob.glob(f"{CLEAN_DIR}/*.sql"))
# Reorder: put 0031 first, then 0003, then 0001 last (cross-schema triggers)
priority = ["0031_master_data_schema", "0003_knowledge_governance_foundation"]
deferred = ["0001_master_data_foundation"]
normal = [f for f in files 
          if not any(p in os.path.basename(f) for p in priority + deferred)]
ordered = (
    [f for p in priority for f in files if p in os.path.basename(f)] +
    normal +
    [f for d in deferred for f in files if d in os.path.basename(f)]
)

total_ok = 0
total_fail = 0
fail_log = []

for f in ordered:
    name = os.path.basename(f).replace(".sql", "")
    with open(f) as fh:
        raw = fh.read()
    
    stmts = split_sql(make_idempotent(raw))
    sql_stmts = [s for s in stmts if is_sql_statement(s)]
    
    if not sql_stmts:
        print(f"  SKIP {name} (no SQL statements)")
        continue
    
    ok = 0
    fail = 0
    print(f"  {name} ({len(sql_stmts)} stmts) ...", end="", flush=True)
    
    for i, stmt in enumerate(sql_stmts):
        success, msg = deploy_stmt(stmt, f"/tmp/stmt_{i}.json")
        if success:
            ok += 1
        else:
            fail += 1
            fail_log.append({"migration": name, "stmt_index": i, "error": msg, "stmt": stmt[:100]})
    
    total_ok += ok
    total_fail += fail
    print(f" {ok} OK, {fail} FAIL")

print(f"\n{'='*60}")
print(f"TOTAL: {total_ok} statements deployed, {total_fail} failed")

with open("/home/ubuntu/haki-navigator/scripts/stmt_deploy_log.json", "w") as f:
    json.dump({"total_ok": total_ok, "total_fail": total_fail, "failures": fail_log}, f, indent=2)
print("Log saved to scripts/stmt_deploy_log.json")
