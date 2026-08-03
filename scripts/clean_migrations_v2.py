#!/usr/bin/env python3
"""
Aggressive SQL cleaner: removes all prose text from migration files.
Uses a state machine to track SQL blocks and remove everything outside them.
"""
import os
import re

INPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations"
OUTPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations/clean"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# SQL statement starters (case-insensitive)
SQL_STARTERS = re.compile(
    r'^\s*(CREATE|ALTER|DROP|INSERT|UPDATE|DELETE|SELECT|GRANT|REVOKE|SET|DO\s+\$\$|DO\s+\$|COMMENT\s+ON|TRUNCATE|BEGIN|COMMIT|ROLLBACK|WITH\s+\w|COPY|ANALYZE|VACUUM|CLUSTER|REINDEX|REFRESH\s+MATERIALIZED)',
    re.IGNORECASE
)

def clean_sql(content):
    """Remove prose text from SQL content, keeping only valid SQL."""
    lines = content.split('\n')
    result = []
    
    in_block = False          # Inside a SQL statement
    dollar_quote_tag = None   # Current $tag$ if inside dollar-quoted string
    paren_depth = 0
    
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Handle dollar-quoted strings
        if dollar_quote_tag is not None:
            result.append(line)
            # Check if this line closes the dollar quote
            if dollar_quote_tag in line:
                # Count occurrences - if odd, we toggle
                count = line.count(dollar_quote_tag)
                if count % 2 == 1:
                    dollar_quote_tag = None
                    # Check if statement ends here
                    if stripped.endswith(';'):
                        in_block = False
                        paren_depth = 0
            i += 1
            continue
        
        # Check for opening dollar quote
        dq_match = re.search(r'\$([^$]*)\$', stripped)
        if dq_match and in_block:
            tag = dq_match.group(0)  # e.g. $$ or $BODY$
            # Count occurrences of this tag
            count = stripped.count(tag)
            if count % 2 == 1:
                # Odd number = we're entering a dollar quote
                dollar_quote_tag = tag
            result.append(line)
            i += 1
            continue
        
        # Inside a SQL block (not dollar-quoted)
        if in_block:
            result.append(line)
            # Track parens
            paren_depth += stripped.count('(') - stripped.count(')')
            paren_depth = max(0, paren_depth)
            # Check for end of statement
            if stripped.endswith(';') and paren_depth == 0:
                in_block = False
            i += 1
            continue
        
        # Not in a block - check if this line starts SQL
        if not stripped:
            result.append(line)  # Keep blank lines
            i += 1
            continue
        
        if stripped.startswith('--'):
            result.append(line)  # Keep SQL comments
            i += 1
            continue
        
        if SQL_STARTERS.match(stripped):
            in_block = True
            paren_depth = stripped.count('(') - stripped.count(')')
            paren_depth = max(0, paren_depth)
            result.append(line)
            if stripped.endswith(';') and paren_depth == 0:
                in_block = False
            i += 1
            continue
        
        # This line is prose - skip it
        # But add a comment so we can see what was removed
        # result.append(f'-- [REMOVED PROSE]: {stripped[:80]}')
        i += 1
    
    return '\n'.join(result)

files = sorted([f for f in os.listdir(INPUT_DIR) if f.endswith('.sql') and not f.startswith('.')])
# Skip the clean subdirectory files
files = [f for f in files if '/' not in f]

print(f"Cleaning {len(files)} migration files...")

for filename in files:
    filepath = os.path.join(INPUT_DIR, filename)
    with open(filepath, 'r') as f:
        content = f.read()
    
    cleaned = clean_sql(content)
    
    out_path = os.path.join(OUTPUT_DIR, filename)
    with open(out_path, 'w') as f:
        f.write(cleaned)
    
    orig_lines = len(content.split('\n'))
    clean_lines = len(cleaned.split('\n'))
    print(f"  {filename}: {orig_lines} → {clean_lines} lines")

print(f"\nDone. Cleaned files in: {OUTPUT_DIR}")
