#!/usr/bin/env python3
"""
Final SQL cleaner: removes all lines that are not valid SQL.
A line is valid SQL if it:
1. Is empty or whitespace-only
2. Starts with -- (SQL comment)
3. Starts with a recognized SQL keyword (case-insensitive)
4. Is a continuation of a multi-line SQL statement (inside parens, dollar-quote, etc.)
5. Starts with common SQL punctuation (;, ), (, $)
"""
import re, glob, os

SQL_KEYWORDS = re.compile(r'^\s*(--|\$|--|SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|GRANT|REVOKE|SET|BEGIN|COMMIT|ROLLBACK|DO|CALL|EXECUTE|EXPLAIN|ANALYZE|VACUUM|TRUNCATE|COPY|COMMENT|NOTIFY|LISTEN|UNLISTEN|LOCK|CLUSTER|REINDEX|REFRESH|CHECKPOINT|DISCARD|LOAD|RESET|SHOW|PREPARE|DEALLOCATE|DECLARE|FETCH|MOVE|CLOSE|OPEN|RETURN|RAISE|PERFORM|IF|ELSIF|ELSE|END|LOOP|WHILE|FOR|FOREACH|EXIT|CONTINUE|CASE|WHEN|THEN|EXCEPTION|LANGUAGE|AS|RETURNS|SECURITY|VOLATILE|STABLE|IMMUTABLE|STRICT|CALLED|COST|ROWS|SUPPORT|TRANSFORM|WINDOW|AGGREGATE|OPERATOR|TYPE|DOMAIN|SEQUENCE|VIEW|MATERIALIZED|INDEX|TRIGGER|RULE|FUNCTION|PROCEDURE|SCHEMA|DATABASE|TABLESPACE|ROLE|USER|GROUP|EXTENSION|SERVER|FOREIGN|WRAPPER|PUBLICATION|SUBSCRIPTION|POLICY|STATISTICS|CONVERSION|COLLATION|CAST|ENCODING|CONFIGURATION|DICTIONARY|PARSER|TEMPLATE|MAPPING|TRANSFORM|OPERATOR|FAMILY|CLASS|AGGREGATE|CONSTRAINT|UNIQUE|PRIMARY|FOREIGN|CHECK|DEFAULT|NOT|NULL|REFERENCES|ON|DEFERRABLE|INITIALLY|DEFERRED|IMMEDIATE|USING|WITH|WITHOUT|OIDS|INHERITS|PARTITION|TABLESPACE|STORAGE|COMPRESSION|GENERATED|ALWAYS|BY|IDENTITY|CYCLE|START|INCREMENT|MINVALUE|MAXVALUE|CACHE|OWNED|LOGGED|UNLOGGED|TEMPORARY|TEMP|GLOBAL|LOCAL|IF|EXISTS|OR|REPLACE|CASCADE|RESTRICT|ONLY|ALL|DISTINCT|INTO|FROM|WHERE|GROUP|HAVING|ORDER|LIMIT|OFFSET|UNION|INTERSECT|EXCEPT|CROSS|INNER|LEFT|RIGHT|FULL|OUTER|JOIN|NATURAL|LATERAL|ON|USING|AS|BETWEEN|IN|LIKE|ILIKE|SIMILAR|IS|ISNULL|NOTNULL|AND|OR|NOT|ANY|SOME|ALL|EXISTS|ARRAY|ROW|OVERLAPS|TABLESAMPLE|REPEATABLE|FOLLOWING|PRECEDING|UNBOUNDED|CURRENT|RANGE|ROWS|GROUPS|FILTER|WITHIN|OVER|PARTITION|NULLS|FIRST|LAST|ASC|DESC|COLLATE|AT|TIME|ZONE|EPOCH|INFINITY|NAN|TRUE|FALSE|UNKNOWN|RETURNING|CONFLICT|NOTHING|DO|EXCLUDED|MATCHED|MERGE|WHEN|THEN|ELSE|END|VALUES|DEFAULT|COPY|FROM|TO|STDIN|STDOUT|BINARY|CSV|HEADER|DELIMITER|QUOTE|ESCAPE|FORCE|QUOTE|NULL|ENCODING|OIDS|FREEZE|VERBOSE|ANALYZE|BUFFERS|TIMING|FORMAT|TEXT|XML|JSON|YAML|COSTS|GENERIC|PLAN|SETTINGS|SUMMARY|WAL|PARALLEL|SAFE|UNSAFE|RESTRICTED|LEAKPROOF|NOT|WINDOW|ROWS|RANGE|GROUPS|EXCLUDE|TIES|OTHERS|CURRENT|ROW|UNBOUNDED|PRECEDING|FOLLOWING|FILTER|WITHIN|GROUP|OVER|PARTITION|BY|ORDER|NULLS|FIRST|LAST)', re.IGNORECASE)

CONTINUATION = re.compile(r'^\s*(\)|,|\(|\$\$|\'|"|\d|[a-z_][a-z0-9_]*\s*[,\)=])', re.IGNORECASE)

def is_valid_sql_line(line):
    stripped = line.strip()
    if not stripped:
        return True
    if SQL_KEYWORDS.match(stripped):
        return True
    if CONTINUATION.match(stripped):
        return True
    # Lines that are purely punctuation/operators
    if re.match(r'^[\s;,\(\)\[\]\{\}]+$', stripped):
        return True
    return False

def clean_file(path):
    with open(path) as f:
        lines = f.readlines()
    
    cleaned = []
    in_dollar_quote = False
    in_paren = 0
    
    for line in lines:
        stripped = line.strip()
        
        # Track dollar quoting
        dollar_count = len(re.findall(r'\$\$', line))
        if dollar_count % 2 == 1:
            in_dollar_quote = not in_dollar_quote
        
        # Track parentheses depth
        if not in_dollar_quote:
            in_paren += line.count('(') - line.count(')')
            in_paren = max(0, in_paren)
        
        # Inside dollar-quoted block or open paren: keep everything
        if in_dollar_quote or in_paren > 0:
            cleaned.append(line)
            continue
        
        # Otherwise, only keep valid SQL lines
        if is_valid_sql_line(stripped):
            cleaned.append(line)
        else:
            # Replace with a comment so line numbers are preserved for debugging
            cleaned.append(f"-- [REMOVED PROSE]: {stripped[:80]}\n")
    
    return ''.join(cleaned)

# Process all clean migration files
clean_dir = "/home/ubuntu/haki-navigator/supabase/migrations/clean"
files = sorted(glob.glob(f"{clean_dir}/*.sql"))
fixed = 0
for f in files:
    result = clean_file(f)
    with open(f, 'w') as fh:
        fh.write(result)
    removed = result.count('[REMOVED PROSE]')
    if removed:
        print(f"  Fixed {os.path.basename(f)}: removed {removed} prose lines")
        fixed += 1

print(f"\nDone. Fixed {fixed} files.")
