#!/usr/bin/env python3
"""
Deploy all migration files to Supabase in order using MCP CLI.
Reads each .sql file from supabase/migrations/ and calls apply_migration.
"""
import os
import json
import subprocess
import sys
import re

PROJECT_ID = "lgrcqxsclmxgytifyrew"
MIGRATIONS_DIR = "/home/ubuntu/haki-navigator/supabase/migrations"

# Get sorted list of migration files
files = sorted([f for f in os.listdir(MIGRATIONS_DIR) if f.endswith('.sql')])

# Allow starting from a specific migration
start_from = sys.argv[1] if len(sys.argv) > 1 else None
if start_from:
    files = [f for f in files if f >= start_from]
    print(f"Starting from: {start_from}")

print(f"Deploying {len(files)} migration files...")
print()

results = []
for filename in files:
    filepath = os.path.join(MIGRATIONS_DIR, filename)
    with open(filepath, 'r') as f:
        sql = f.read().strip()
    
    if not sql:
        print(f"  SKIP (empty): {filename}")
        continue
    
    # Migration name without .sql extension
    name = filename[:-4]
    
    # Write SQL to temp file to avoid shell escaping issues
    tmp_file = f"/tmp/migration_{name}.json"
    payload = {
        "project_id": PROJECT_ID,
        "name": name,
        "query": sql
    }
    with open(tmp_file, 'w') as f:
        json.dump(payload, f)
    
    print(f"  Deploying: {filename} ({len(sql.splitlines())} lines)...", end=' ', flush=True)
    
    result = subprocess.run(
        ["manus-mcp-cli", "tool", "call", "apply_migration", "--server", "supabase", "--input-file", tmp_file],
        capture_output=True, text=True, timeout=120
    )
    
    output = result.stdout + result.stderr
    
    if '"success":true' in output or '"success": true' in output:
        print("✅ OK")
        results.append((filename, "OK", ""))
    else:
        # Extract error message
        error_match = re.search(r'"message"\s*:\s*"([^"]+)"', output)
        error = error_match.group(1) if error_match else output[-200:].strip()
        print(f"❌ FAILED: {error[:120]}")
        results.append((filename, "FAILED", error))
    
    # Clean up temp file
    os.remove(tmp_file)

print()
print("=" * 70)
print("DEPLOYMENT SUMMARY")
print("=" * 70)
ok = [r for r in results if r[1] == "OK"]
failed = [r for r in results if r[1] == "FAILED"]
print(f"  Succeeded: {len(ok)}")
print(f"  Failed:    {len(failed)}")
print()
if failed:
    print("FAILED MIGRATIONS:")
    for f, status, err in failed:
        print(f"  - {f}: {err[:100]}")
