#!/usr/bin/env python3
"""
Precise SQL cleaner v3: uses strict patterns to identify SQL statement starts.
SQL keywords must be followed by valid SQL tokens (table names, schema names, etc.)
not by prose words.
"""
import os
import re

INPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations"
OUTPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations/clean"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Strict SQL statement starters - keyword must be followed by valid SQL token
# Valid SQL tokens: identifiers (word chars), quotes, parens, keywords
SQL_STMT_PATTERNS = [
    # CREATE statements
    re.compile(r'^\s*CREATE\s+(OR\s+REPLACE\s+)?(EXTENSION|SCHEMA|TABLE|INDEX|UNIQUE\s+INDEX|FUNCTION|PROCEDURE|TRIGGER|VIEW|MATERIALIZED\s+VIEW|TYPE|DOMAIN|SEQUENCE|ROLE|USER|DATABASE|PUBLICATION|SUBSCRIPTION|POLICY|RULE|AGGREGATE|OPERATOR|CAST|LANGUAGE|CONVERSION|TABLESPACE|COLLATION|STATISTICS|EVENT\s+TRIGGER|FOREIGN|ACCESS|TRANSFORM|SERVER|WRAPPER|MAPPING)\s', re.IGNORECASE),
    # ALTER statements - must be followed by TABLE/SCHEMA/TYPE/etc.
    re.compile(r'^\s*ALTER\s+(TABLE|SCHEMA|TYPE|SEQUENCE|VIEW|MATERIALIZED\s+VIEW|INDEX|FUNCTION|PROCEDURE|TRIGGER|ROLE|USER|DATABASE|PUBLICATION|SUBSCRIPTION|POLICY|RULE|AGGREGATE|OPERATOR|CAST|LANGUAGE|CONVERSION|TABLESPACE|COLLATION|STATISTICS|SERVER|WRAPPER|MAPPING|FOREIGN|EXTENSION|SYSTEM)\s', re.IGNORECASE),
    # DROP statements
    re.compile(r'^\s*DROP\s+(TABLE|SCHEMA|TYPE|SEQUENCE|VIEW|MATERIALIZED\s+VIEW|INDEX|FUNCTION|PROCEDURE|TRIGGER|ROLE|USER|DATABASE|PUBLICATION|SUBSCRIPTION|POLICY|RULE|AGGREGATE|OPERATOR|CAST|LANGUAGE|CONVERSION|TABLESPACE|COLLATION|STATISTICS|SERVER|WRAPPER|MAPPING|FOREIGN|EXTENSION|ACCESS|TRANSFORM|EVENT\s+TRIGGER)\s', re.IGNORECASE),
    # INSERT/UPDATE/DELETE/SELECT
    re.compile(r'^\s*(INSERT\s+INTO|UPDATE\s+\w|DELETE\s+FROM|SELECT\s)', re.IGNORECASE),
    # GRANT/REVOKE
    re.compile(r'^\s*(GRANT|REVOKE)\s+(ALL|SELECT|INSERT|UPDATE|DELETE|TRUNCATE|REFERENCES|TRIGGER|USAGE|EXECUTE|CREATE|CONNECT|TEMPORARY|TEMP)', re.IGNORECASE),
    # SET/RESET
    re.compile(r'^\s*(SET|RESET)\s+\w', re.IGNORECASE),
    # DO blocks
    re.compile(r'^\s*DO\s+\$', re.IGNORECASE),
    # COMMENT ON
    re.compile(r'^\s*COMMENT\s+ON\s+(TABLE|COLUMN|SCHEMA|INDEX|VIEW|SEQUENCE|FUNCTION|PROCEDURE|TRIGGER|TYPE|DOMAIN|AGGREGATE|OPERATOR|CAST|LANGUAGE|CONVERSION|TABLESPACE|ROLE|DATABASE|EXTENSION|POLICY|RULE|COLLATION|STATISTICS)\s', re.IGNORECASE),
    # TRUNCATE
    re.compile(r'^\s*TRUNCATE\s+(TABLE\s+)?\w', re.IGNORECASE),
    # Continuation lines inside blocks (these are handled by in_block state)
]

def is_sql_start(line):
    stripped = line.strip()
    for pat in SQL_STMT_PATTERNS:
        if pat.match(stripped):
            return True
    return False

def find_dollar_quote(text):
    """Find the first dollar-quote tag in text."""
    m = re.search(r'\$([A-Za-z_][A-Za-z0-9_]*)?\$', text)
    return m.group(0) if m else None

def clean_sql(content):
    lines = content.split('\n')
    result = []
    
    in_block = False
    dollar_quote_tag = None
    paren_depth = 0
    
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Inside dollar-quoted string
        if dollar_quote_tag is not None:
            result.append(line)
            if dollar_quote_tag in line:
                # Count occurrences
                parts = line.split(dollar_quote_tag)
                # If even number of splits means odd number of tags
                if len(parts) % 2 == 0:
                    dollar_quote_tag = None
                    if stripped.endswith(';'):
                        in_block = False
                        paren_depth = 0
            i += 1
            continue
        
        # Inside a SQL block
        if in_block:
            result.append(line)
            # Check for dollar quote opening
            dq = find_dollar_quote(stripped)
            if dq:
                parts = stripped.split(dq)
                if len(parts) % 2 == 0:  # odd number of tags = entering
                    dollar_quote_tag = dq
                    i += 1
                    continue
            # Track parens
            paren_depth += stripped.count('(') - stripped.count(')')
            paren_depth = max(0, paren_depth)
            if stripped.endswith(';') and paren_depth == 0:
                in_block = False
            i += 1
            continue
        
        # Not in a block
        if not stripped:
            result.append(line)
            i += 1
            continue
        
        if stripped.startswith('--'):
            result.append(line)
            i += 1
            continue
        
        if is_sql_start(line):
            in_block = True
            # Check for dollar quote
            dq = find_dollar_quote(stripped)
            if dq:
                parts = stripped.split(dq)
                if len(parts) % 2 == 0:
                    dollar_quote_tag = dq
            paren_depth = stripped.count('(') - stripped.count(')')
            paren_depth = max(0, paren_depth)
            result.append(line)
            if stripped.endswith(';') and paren_depth == 0 and dollar_quote_tag is None:
                in_block = False
            i += 1
            continue
        
        # Prose line - skip
        i += 1
    
    return '\n'.join(result)

files = sorted([f for f in os.listdir(INPUT_DIR) if f.endswith('.sql')])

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
