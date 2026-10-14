#!/usr/bin/env python3
"""
Split pasted_content.txt into individual migration files.
Each migration starts with a line matching: -- Migration: XXXX_name.sql
"""
import re
import os

INPUT = "/home/ubuntu/upload/pasted_content.txt"
OUTPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations"
os.makedirs(OUTPUT_DIR, exist_ok=True)

with open(INPUT, "r") as f:
    content = f.read()

# Split on migration header lines
# Pattern: line starting with -- Migration: followed by filename
pattern = re.compile(r'(?=^-- Migration:\s+(\S+))', re.MULTILINE)
parts = pattern.split(content)

migrations = {}
i = 0
while i < len(parts):
    part = parts[i]
    if part.strip() == '':
        i += 1
        continue
    # Check if this is a filename (from the capture group)
    if re.match(r'^\d+_\S+\.sql', part.strip()):
        filename = part.strip()
        # Next part is the actual SQL content
        if i + 1 < len(parts):
            sql_body = parts[i + 1]
            # Find the header line in the SQL body
            # The full block starts from the -- === line before "-- Migration:"
            key = filename
            if key in migrations:
                # Append to existing (duplicate migration names get merged)
                migrations[key] += "\n" + sql_body
            else:
                migrations[key] = sql_body
            i += 2
        else:
            i += 1
    else:
        i += 1

# Write each migration file
written = []
for filename, sql in sorted(migrations.items()):
    # Clean up the filename - remove (CORRECTED) etc
    clean_name = re.sub(r'\s*\([^)]+\)', '', filename).strip()
    out_path = os.path.join(OUTPUT_DIR, clean_name)
    with open(out_path, "w") as f:
        f.write(sql.strip() + "\n")
    written.append((clean_name, len(sql.split('\n'))))
    print(f"  Written: {clean_name} ({len(sql.split(chr(10)))} lines)")

print(f"\nTotal: {len(written)} migration files written to {OUTPUT_DIR}")
