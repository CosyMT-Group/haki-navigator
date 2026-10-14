#!/usr/bin/env python3
"""
Batch deploy all clean migration files to Supabase using execute_sql.
Adds IF NOT EXISTS to all CREATE TABLE/TYPE/INDEX/FUNCTION statements.
Skips 0001 (cross-schema triggers) and deploys it last.
"""
import json, os, glob, subprocess, re, sys

PROJECT_ID = "lgrcqxsclmxgytifyrew"
CLEAN_DIR = "/home/ubuntu/haki-navigator/supabase/migrations/clean"
LOG = []

def make_idempotent(sql):
    """Add IF NOT EXISTS to CREATE statements where possible."""
    sql = re.sub(r'\bCREATE TABLE (?!IF NOT EXISTS)', 'CREATE TABLE IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE TYPE (?!IF NOT EXISTS)', 'CREATE TYPE IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE INDEX (?!IF NOT EXISTS|CONCURRENTLY IF NOT EXISTS)', 'CREATE INDEX IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE UNIQUE INDEX (?!IF NOT EXISTS)', 'CREATE UNIQUE INDEX IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE SCHEMA (?!IF NOT EXISTS)', 'CREATE SCHEMA IF NOT EXISTS ', sql)
    sql = re.sub(r'\bCREATE SEQUENCE (?!IF NOT EXISTS)', 'CREATE SEQUENCE IF NOT EXISTS ', sql)
    return sql

def deploy(name, sql):
    payload = {"project_id": PROJECT_ID, "query": sql}
    tmp = f"/tmp/batch_{name}.json"
    with open(tmp, "w") as f:
        json.dump(payload, f)
    result = subprocess.run(
        ["manus-mcp-cli", "tool", "call", "execute_sql", "--server", "supabase", "--input-file", tmp],
        capture_output=True, text=True, timeout=120
    )
    out = result.stdout + result.stderr
    os.unlink(tmp)
    if '"error"' in out.lower() and '"success"' not in out:
        # Extract error message
        m = re.search(r'message.*?(?=\\n|\\\\n|$)', out)
        err = m.group(0)[:200] if m else out[:200]
        return False, err
    return True, "OK"

# Get all migration files in order, defer 0001 to end
files = sorted(glob.glob(f"{CLEAN_DIR}/*.sql"))
deferred = []
normal = []
for f in files:
    name = os.path.basename(f).replace(".sql", "")
    if name == "0001_master_data_foundation":
        deferred.append(f)
    else:
        normal.append(f)

all_files = normal + deferred
total = len(all_files)
success = 0
failed = 0

print(f"Deploying {total} migrations to Supabase project {PROJECT_ID}")
print("=" * 60)

for f in all_files:
    name = os.path.basename(f).replace(".sql", "")
    with open(f) as fh:
        raw_sql = fh.read()
    
    # Check if file has any real SQL
    has_sql = any(
        l.strip() and not l.strip().startswith("--")
        for l in raw_sql.split("\n")
    )
    if not has_sql:
        print(f"  SKIP  {name} (empty)")
        continue
    
    sql = make_idempotent(raw_sql)
    print(f"  EXEC  {name} ({len(sql)} chars) ... ", end="", flush=True)
    
    ok, msg = deploy(name, sql)
    if ok:
        print("OK")
        success += 1
    else:
        print(f"FAIL")
        print(f"        {msg[:150]}")
        failed += 1
        LOG.append({"migration": name, "error": msg})

print("=" * 60)
print(f"Results: {success} succeeded, {failed} failed out of {total} total")

if LOG:
    print("\nFailed migrations:")
    for entry in LOG:
        print(f"  - {entry['migration']}: {entry['error'][:100]}")

# Write log
with open("/home/ubuntu/haki-navigator/scripts/deploy_log.json", "w") as f:
    json.dump({"success": success, "failed": failed, "errors": LOG}, f, indent=2)
print("\nLog saved to scripts/deploy_log.json")
