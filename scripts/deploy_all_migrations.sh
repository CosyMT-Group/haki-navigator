#!/bin/bash
# Deploy all clean migration files to Supabase in order
# Usage: bash scripts/deploy_all_migrations.sh

PROJECT_ID="lgrcqxsclmxgytifyrew"
CLEAN_DIR="/home/ubuntu/haki-navigator/supabase/migrations/clean"
LOG_FILE="/home/ubuntu/haki-navigator/scripts/deploy_log.txt"

echo "Starting migration deployment at $(date)" | tee "$LOG_FILE"
echo "Project: $PROJECT_ID" | tee -a "$LOG_FILE"
echo "---" | tee -a "$LOG_FILE"

SUCCESS=0
FAILED=0
SKIPPED=0

for sql_file in $(ls "$CLEAN_DIR"/*.sql | sort); do
    filename=$(basename "$sql_file")
    migration_name="${filename%.sql}"
    
    # Create temp JSON input file
    tmp_json="/tmp/migration_${migration_name}.json"
    python3 -c "
import json
with open('$sql_file') as f:
    sql = f.read()
# Skip empty migrations
sql_stripped = '\n'.join(l for l in sql.split('\n') if l.strip() and not l.strip().startswith('--'))
if not sql_stripped.strip():
    print('EMPTY')
    exit(0)
payload = {'project_id': '$PROJECT_ID', 'name': '$migration_name', 'query': sql}
with open('$tmp_json', 'w') as f:
    json.dump(payload, f)
print('OK')
" 2>&1
    
    status=$?
    
    # Check if file was empty
    if [ ! -f "$tmp_json" ]; then
        echo "  SKIP  $filename (empty)" | tee -a "$LOG_FILE"
        SKIPPED=$((SKIPPED + 1))
        continue
    fi
    
    echo -n "  DEPLOY $filename ... " | tee -a "$LOG_FILE"
    
    result=$(manus-mcp-cli tool call apply_migration --server supabase --input-file "$tmp_json" 2>&1)
    exit_code=$?
    
    if echo "$result" | grep -q '"error"'; then
        error_msg=$(echo "$result" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('error',{}).get('message','unknown')[:120])" 2>/dev/null || echo "$result" | head -1)
        echo "FAILED: $error_msg" | tee -a "$LOG_FILE"
        FAILED=$((FAILED + 1))
    else
        echo "OK" | tee -a "$LOG_FILE"
        SUCCESS=$((SUCCESS + 1))
    fi
    
    rm -f "$tmp_json"
done

echo "---" | tee -a "$LOG_FILE"
echo "Results: $SUCCESS succeeded, $FAILED failed, $SKIPPED skipped" | tee -a "$LOG_FILE"
echo "Completed at $(date)" | tee -a "$LOG_FILE"
