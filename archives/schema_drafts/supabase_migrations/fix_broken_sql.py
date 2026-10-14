#!/usr/bin/env python3
"""
Comprehensive fixer for broken SQL patterns in migration files.
The previous cleaning pass removed lines that were part of multi-line SQL statements,
leaving broken SQL. This script finds and reports all such patterns.
"""
import re, glob, sys

CLEAN_DIR = "/home/ubuntu/haki-navigator/supabase/migrations/clean"

def find_issues(content, filename):
    """Find all [REMOVED PROSE] lines that break SQL continuity."""
    issues = []
    lines = content.split('\n')
    
    for i, line in enumerate(lines):
        if '-- [REMOVED PROSE]:' not in line:
            continue
        
        # Check what comes BEFORE this line (what SQL statement was interrupted)
        prev_lines = [l.rstrip() for l in lines[max(0,i-3):i]]
        # Check what comes AFTER this line (SQL continuation)
        next_lines = [l.rstrip() for l in lines[i+1:min(len(lines),i+4)]]
        
        # Get the removed content
        removed = re.sub(r'-- \[REMOVED PROSE\]: ?', '', line).strip()
        
        # Pattern 1: ALTER TABLE ... [REMOVED PROSE]: ADD COLUMN/CONSTRAINT ... \n continuation
        if any('ALTER TABLE' in pl for pl in prev_lines):
            next_sql = next_lines[0].strip() if next_lines else ''
            if next_sql.startswith(('FOREIGN KEY', 'ADD CONSTRAINT', 'ADD COLUMN', 'DROP COLUMN', 'ALTER COLUMN')):
                issues.append({
                    'line': i+1,
                    'type': 'broken_alter_table',
                    'removed': removed,
                    'context': '\n'.join(prev_lines[-2:] + [line] + next_lines[:2])
                })
        
        # Pattern 2: [REMOVED PROSE] removes content that was part of an array/list
        # e.g., ]) AS dim, seed_provenance;
        if removed.startswith('])') or removed.startswith(') AS'):
            issues.append({
                'line': i+1,
                'type': 'broken_array_close',
                'removed': removed,
                'context': '\n'.join(prev_lines[-2:] + [line] + next_lines[:2])
            })
        
        # Pattern 3: [REMOVED PROSE] removes ADD COLUMN/CONSTRAINT that was on its own line
        if re.match(r'ADD (COLUMN|CONSTRAINT)', removed):
            issues.append({
                'line': i+1,
                'type': 'removed_add_clause',
                'removed': removed,
                'context': '\n'.join(prev_lines[-2:] + [line] + next_lines[:2])
            })
    
    return issues

# Scan all files
all_issues = {}
for f in sorted(glob.glob(f"{CLEAN_DIR}/*.sql")):
    name = f.split('/')[-1]
    if '0042_deferred_fk' in name or '0043_schema_validation' in name:
        continue
    with open(f) as fh:
        content = fh.read()
    
    issues = find_issues(content, name)
    if issues:
        all_issues[name] = issues

if all_issues:
    print(f"Found issues in {len(all_issues)} files:\n")
    for name, issues in all_issues.items():
        print(f"\n{'='*60}")
        print(f"FILE: {name}")
        for issue in issues:
            print(f"\n  Line {issue['line']} [{issue['type']}]:")
            print(f"  Removed: {issue['removed'][:80]}")
            print(f"  Context:")
            for cl in issue['context'].split('\n'):
                print(f"    {cl}")
else:
    print("No issues found!")
