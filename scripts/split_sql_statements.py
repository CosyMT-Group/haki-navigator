#!/usr/bin/env python3
"""
Split a PostgreSQL SQL file into individual statements, handling:
- Dollar-quoted strings ($$ ... $$)
- Standard string literals ('...')
- Comments (-- and /* */)
- DO blocks
"""
import re

def split_sql(sql: str) -> list[str]:
    """Split SQL into individual statements, respecting dollar-quoting and DO blocks."""
    statements = []
    current = []
    i = 0
    n = len(sql)
    in_dollar_quote = False
    dollar_tag = ""
    in_single_quote = False
    in_line_comment = False
    in_block_comment = False
    
    while i < n:
        ch = sql[i]
        
        # Handle line comments
        if not in_dollar_quote and not in_single_quote and not in_block_comment:
            if ch == '-' and i+1 < n and sql[i+1] == '-':
                in_line_comment = True
                current.append(ch)
                i += 1
                continue
        
        if in_line_comment:
            current.append(ch)
            if ch == '\n':
                in_line_comment = False
            i += 1
            continue
        
        # Handle block comments
        if not in_dollar_quote and not in_single_quote and not in_line_comment:
            if ch == '/' and i+1 < n and sql[i+1] == '*':
                in_block_comment = True
                current.append(ch)
                i += 1
                continue
        
        if in_block_comment:
            current.append(ch)
            if ch == '*' and i+1 < n and sql[i+1] == '/':
                current.append(sql[i+1])
                i += 2
                in_block_comment = False
                continue
            i += 1
            continue
        
        # Handle dollar quoting
        if not in_single_quote and not in_line_comment and not in_block_comment:
            if ch == '$':
                # Check for dollar quote tag
                end = sql.find('$', i+1)
                if end != -1:
                    tag = sql[i:end+1]
                    if re.match(r'^\$[A-Za-z0-9_]*\$$', tag):
                        if not in_dollar_quote:
                            in_dollar_quote = True
                            dollar_tag = tag
                            current.append(sql[i:end+1])
                            i = end + 1
                            continue
                        elif tag == dollar_tag:
                            in_dollar_quote = False
                            dollar_tag = ""
                            current.append(sql[i:end+1])
                            i = end + 1
                            continue
        
        if in_dollar_quote:
            current.append(ch)
            i += 1
            continue
        
        # Handle single quotes
        if ch == "'" and not in_line_comment and not in_block_comment:
            in_single_quote = not in_single_quote
            # Handle escaped quotes ''
            if not in_single_quote and i+1 < n and sql[i+1] == "'":
                in_single_quote = True
            current.append(ch)
            i += 1
            continue
        
        if in_single_quote:
            current.append(ch)
            i += 1
            continue
        
        # Statement terminator
        if ch == ';':
            current.append(ch)
            stmt = ''.join(current).strip()
            if stmt and stmt != ';':
                statements.append(stmt)
            current = []
            i += 1
            continue
        
        current.append(ch)
        i += 1
    
    # Handle any remaining content
    remaining = ''.join(current).strip()
    if remaining and remaining not in (';', ''):
        statements.append(remaining)
    
    return statements


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        with open(sys.argv[1]) as f:
            sql = f.read()
        stmts = split_sql(sql)
        print(f"Split into {len(stmts)} statements")
        for i, s in enumerate(stmts[:5]):
            print(f"\n--- Statement {i+1} ({len(s)} chars) ---")
            print(s[:200])
