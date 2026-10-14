#!/usr/bin/env python3
"""
Clean migration SQL files by removing prose text mixed into SQL.
Keeps only valid SQL statements and SQL comments (-- ...).
Writes cleaned versions to supabase/migrations/clean/ directory.
"""
import os
import re

INPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations"
OUTPUT_DIR = "/home/ubuntu/haki-navigator/supabase/migrations/clean"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# SQL keywords that start valid statements
SQL_STARTERS = re.compile(
    r'^(CREATE|ALTER|DROP|INSERT|UPDATE|DELETE|SELECT|GRANT|REVOKE|SET|DO|COMMENT|TRUNCATE|BEGIN|COMMIT|ROLLBACK|WITH|COPY|ANALYZE|VACUUM|CLUSTER|REINDEX|REFRESH|NOTIFY|LISTEN|UNLISTEN|CALL|EXECUTE|PREPARE|DEALLOCATE|EXPLAIN|LOCK|FETCH|MOVE|CLOSE|DECLARE|OPEN|RAISE|RETURN|PERFORM|GET|SHOW|RESET|LOAD|CHECKPOINT|DISCARD|REASSIGN|SECURITY|IMPORT|FOREIGN|RULE|POLICY|SEQUENCE|SCHEMA|EXTENSION|FUNCTION|PROCEDURE|TRIGGER|VIEW|INDEX|MATERIALIZED|TYPE|DOMAIN|AGGREGATE|OPERATOR|CAST|LANGUAGE|CONVERSION|TABLESPACE|ROLE|USER|DATABASE|PUBLICATION|SUBSCRIPTION|EVENT|SERVER|WRAPPER|MAPPING|TRANSFORM|ACCESS|COLLATION|STATISTICS)',
    re.IGNORECASE
)

# Lines that are clearly prose (not SQL)
PROSE_PATTERNS = [
    re.compile(r'^[A-Z][a-z].*:$'),  # "Important:", "Note:", etc.
    re.compile(r'^[A-Z][a-z].*(should|must|will|can|may|need|require|recommend|suggest|option|choice|fix|add|remove|update|check|verify|ensure|consider|note|warning|error|issue|problem|solution|approach|strategy|decision|question|answer|result|output|input|example|sample|template|pattern|format|structure|design|architecture|implementation|specification|requirement|constraint|rule|policy|standard|convention|guideline|principle|practice|method|technique|process|workflow|procedure|step|task|action|operation|function|feature|capability|behavior|property|attribute|value|type|class|category|group|set|list|collection|array|map|object|entity|record|row|column|field|table|schema|database|system|application|service|component|module|layer|tier|level|stage|phase|version|release|update|change|modification|addition|deletion|removal|replacement|refactoring|migration|upgrade|downgrade|rollback|backup|restore|recovery|maintenance|monitoring|logging|auditing|testing|debugging|profiling|optimization|performance|scalability|reliability|availability|security|privacy|compliance|governance|management|administration|configuration|deployment|installation|setup|initialization|bootstrap|seed|populate|load|import|export|sync|replicate|distribute|partition|shard|index|cache|queue|batch|stream|event|message|notification|alert|report|dashboard|visualization|chart|graph|diagram|model|schema|specification|documentation|comment|annotation|label|tag|category|classification|taxonomy|ontology|vocabulary|glossary|dictionary|registry|catalog|inventory|manifest|log|history|audit|trace|record|entry|item|element|node|edge|vertex|link|connection|relationship|association|dependency|reference|pointer|key|identifier|code|token|hash|signature|certificate|credential|permission|role|privilege|access|control|policy|rule|constraint|validation|verification|authentication|authorization|encryption|decryption|compression|decompression|serialization|deserialization|encoding|decoding|parsing|formatting|transformation|conversion|mapping|translation|localization|internationalization|globalization|customization|personalization|configuration|setting|option|parameter|argument|variable|constant|literal|expression|statement|clause|predicate|condition|filter|sort|order|group|aggregate|join|union|intersect|except|subquery|view|materialized|temporary|virtual|physical|logical|abstract|concrete|generic|specific|general|particular|universal|local|global|internal|external|public|private|protected|restricted|confidential|sensitive|personal|anonymous|pseudonymous|aggregate|statistical|operational|analytical|transactional|historical|archival|backup|replica|mirror|snapshot|version|revision|draft|published|active|inactive|deprecated|retired|deleted|archived|suspended|blocked|locked|frozen|sealed|signed|verified|validated|approved|rejected|pending|processing|completed|failed|cancelled|expired|timeout|error|warning|info|debug|trace|fatal|critical|high|medium|low|none|unknown|undefined|null|empty|default|custom|standard|extended|enhanced|advanced|basic|simple|complex|compound|composite|derived|computed|calculated|generated|synthetic|artificial|natural|raw|processed|cleaned|normalized|denormalized|structured|unstructured|semi-structured|binary|text|numeric|boolean|date|time|timestamp|interval|duration|period|range|array|json|jsonb|xml|csv|tsv|yaml|toml|ini|env|sql|html|css|javascript|typescript|python|java|go|rust|c|cpp|ruby|php|swift|kotlin|scala|haskell|erlang|elixir|clojure|lisp|scheme|prolog|ml|ocaml|fsharp|vb|pascal|delphi|cobol|fortran|assembly|bash|shell|powershell|batch|makefile|dockerfile|kubernetes|terraform|ansible|puppet|chef|salt|vagrant|helm|kustomize|argocd|flux|tekton|jenkins|github|gitlab|bitbucket|jira|confluence|slack|teams|zoom|meet|hangouts|skype|discord|telegram|whatsapp|signal|email|sms|push|webhook|api|rest|graphql|grpc|websocket|mqtt|amqp|kafka|rabbitmq|redis|memcached|elasticsearch|opensearch|solr|lucene|mongodb|cassandra|dynamodb|firestore|bigtable|spanner|aurora|rds|mysql|postgres|sqlite|oracle|mssql|db2|sybase|informix|teradata|snowflake|bigquery|redshift|databricks|spark|hadoop|hive|pig|flink|beam|airflow|luigi|prefect|dagster|dbt|fivetran|stitch|airbyte|meltano|singer|tap|target|source|destination|pipeline|etl|elt|cdc|replication|streaming|batch|micro|nano|pico|femto|atto|zepto|yocto|kilo|mega|giga|tera|peta|exa|zetta|yotta|bit|byte|kilobyte|megabyte|gigabyte|terabyte|petabyte|exabyte|zettabyte|yottabyte|millisecond|microsecond|nanosecond|picosecond|femtosecond|attosecond|second|minute|hour|day|week|month|year|decade|century|millennium)'),
    re.compile(r'^\d+\.\s+[A-Z]'),  # "1. Something"
    re.compile(r'^[A-Z][A-Z\s]+:$'),  # "IMPORTANT NOTE:"
    re.compile(r'^(Table|Item|Location|Fix|Source|Target|Before|After|Note|Warning|Error|Gap|Issue|Problem|Solution|Option|Choice|Approach|Strategy|Decision|Question|Answer|Result|Output|Input|Example|Sample|Template|Pattern|Format|Structure|Design|Architecture|Implementation|Specification|Requirement|Constraint|Rule|Policy|Standard|Convention|Guideline|Principle|Practice|Method|Technique|Process|Workflow|Procedure|Step|Task|Action|Operation|Function|Feature|Capability|Behavior|Property|Attribute|Value|Type|Class|Category|Group|Set|List|Collection|Array|Map|Object|Entity|Record|Row|Column|Field|Schema|Database|System|Application|Service|Component|Module|Layer|Tier|Level|Stage|Phase|Version|Release|Update|Change|Modification|Addition|Deletion|Removal|Replacement|Refactoring|Migration|Upgrade|Downgrade|Rollback|Backup|Restore|Recovery|Maintenance|Monitoring|Logging|Auditing|Testing|Debugging|Profiling|Optimization|Performance|Scalability|Reliability|Availability|Security|Privacy|Compliance|Governance|Management|Administration|Configuration|Deployment|Installation|Setup|Initialization|Bootstrap|Seed|Populate|Load|Import|Export|Sync|Replicate|Distribute|Partition|Shard|Index|Cache|Queue|Batch|Stream|Event|Message|Notification|Alert|Report|Dashboard|Visualization|Chart|Graph|Diagram|Model)\s*$', re.IGNORECASE),
]

def is_sql_line(line):
    stripped = line.strip()
    if not stripped:
        return True  # Keep blank lines
    if stripped.startswith('--'):
        return True  # Keep SQL comments
    if stripped.startswith('/*') or stripped.startswith('*/') or stripped.startswith('*'):
        return True  # Keep block comments
    if SQL_STARTERS.match(stripped):
        return True
    # Inside a SQL block (continuation lines)
    # These are hard to detect without a full parser, so we use heuristics:
    # Lines that end with comma, semicolon, opening paren, or are continuation
    if stripped.endswith((',', ';', '(', ')', '$$', "$$;", "$$\n")):
        return True
    # Lines that start with SQL-like tokens
    if re.match(r'^(REFERENCES|ON|WHERE|AND|OR|NOT|IN|IS|NULL|DEFAULT|CHECK|UNIQUE|PRIMARY|FOREIGN|KEY|CONSTRAINT|INDEX|USING|WITH|AS|FROM|TO|FOR|EACH|ROW|STATEMENT|EXECUTE|FUNCTION|PROCEDURE|LANGUAGE|RETURNS|RETURN|DECLARE|BEGIN|END|IF|THEN|ELSE|ELSIF|LOOP|EXIT|CONTINUE|RAISE|EXCEPTION|NOTICE|WARNING|INFO|DEBUG|LOG|PERFORM|GET|DIAGNOSTICS|FOUND|ROW_COUNT|RESULT_OID|PG_CONTEXT|PG_EXCEPTION_DETAIL|PG_EXCEPTION_HINT|PG_EXCEPTION_CONTEXT|STRICT|INTO|USING|OPEN|CLOSE|FETCH|MOVE|NEXT|PRIOR|FIRST|LAST|ABSOLUTE|RELATIVE|FORWARD|BACKWARD|ALL|SCROLL|NO|HOLD|CURSOR|REFCURSOR|RECORD|SETOF|TABLE|VOID|TRIGGER|EVENT|BEFORE|AFTER|INSTEAD|INSERT|UPDATE|DELETE|TRUNCATE|NEW|OLD|TG_OP|TG_NAME|TG_TABLE_NAME|TG_TABLE_SCHEMA|TG_RELID|TG_WHEN|TG_LEVEL|TG_NARGS|TG_ARGV|TG_EVENT|COALESCE|NULLIF|GREATEST|LEAST|CASE|WHEN|THEN|ELSE|END|CAST|EXTRACT|OVERLAY|POSITION|SUBSTRING|TRIM|LEADING|TRAILING|BOTH|SIMILAR|ESCAPE|ILIKE|LIKE|BETWEEN|SYMMETRIC|ASYMMETRIC|DISTINCT|ALL|ANY|SOME|EXISTS|ARRAY|ROW|VALUE|VALUES|LATERAL|CROSS|INNER|LEFT|RIGHT|FULL|OUTER|JOIN|NATURAL|USING|ON|UNION|INTERSECT|EXCEPT|ORDER|BY|ASC|DESC|NULLS|FIRST|LAST|LIMIT|OFFSET|FETCH|ONLY|WITH|TIES|GROUP|HAVING|WINDOW|PARTITION|OVER|ROWS|RANGE|GROUPS|UNBOUNDED|PRECEDING|FOLLOWING|CURRENT|EXCLUDE|TIES|OTHERS|NO|OTHERS|FILTER|WITHIN|GROUP|TABLESAMPLE|REPEATABLE|ORDINALITY|ROWS|FROM|UNNEST|GENERATE_SERIES|PG_SLEEP|NOW|CURRENT_TIMESTAMP|CURRENT_DATE|CURRENT_TIME|LOCALTIME|LOCALTIMESTAMP|CURRENT_USER|SESSION_USER|CURRENT_ROLE|CURRENT_CATALOG|CURRENT_SCHEMA|CURRENT_SCHEMAS|CURRENT_DATABASE|PG_BACKEND_PID|PG_POSTMASTER_START_TIME|PG_CONF_LOAD_TIME|INET_SERVER_ADDR|INET_SERVER_PORT|INET_CLIENT_ADDR|INET_CLIENT_PORT|VERSION|TXID_CURRENT|TXID_CURRENT_SNAPSHOT|TXID_SNAPSHOT_XMIN|TXID_SNAPSHOT_XMAX|TXID_SNAPSHOT_XIPS|TXID_VISIBLE_IN_SNAPSHOT|PG_CURRENT_XACT_ID|PG_CURRENT_SNAPSHOT|PG_SNAPSHOT_XMIN|PG_SNAPSHOT_XMAX|PG_SNAPSHOT_XIPS|PG_VISIBLE_IN_SNAPSHOT|PG_XACT_COMMIT_TIMESTAMP|PG_LAST_COMMITTED_XACT)', stripped, re.IGNORECASE):
        return True
    # Lines with SQL data types
    if re.match(r'^\s*(UUID|TEXT|VARCHAR|CHAR|INTEGER|INT|BIGINT|SMALLINT|NUMERIC|DECIMAL|REAL|DOUBLE|FLOAT|BOOLEAN|BOOL|DATE|TIME|TIMESTAMP|TIMESTAMPTZ|INTERVAL|BYTEA|JSON|JSONB|ARRAY|SERIAL|BIGSERIAL|SMALLSERIAL|OID|REGCLASS|REGTYPE|REGPROC|REGPROCEDURE|REGOPER|REGOPERATOR|REGCONFIG|REGDICTIONARY|REGROLE|REGNAMESPACE|INET|CIDR|MACADDR|MACADDR8|BIT|VARBIT|TSVECTOR|TSQUERY|POINT|LINE|LSEG|BOX|PATH|POLYGON|CIRCLE|GEOMETRY|GEOGRAPHY|HSTORE|LTREE|LQUERY|LTXTQUERY|CUBE|SEG|EARTH|MONEY|PG_LSN|TXID_SNAPSHOT|PG_SNAPSHOT|XID|CID|TID|NAME|VOID|TRIGGER|EVENT_TRIGGER|LANGUAGE_HANDLER|FDW_HANDLER|TSM_HANDLER|INDEX_AM_HANDLER|TABLE_AM_HANDLER|INTERNAL|OPAQUE|ANYELEMENT|ANYARRAY|ANYNONARRAY|ANYENUM|ANYRANGE|ANYMULTIRANGE|ANYCOMPATIBLE|ANYCOMPATIBLEARRAY|ANYCOMPATIBLENONARRAY|ANYCOMPATIBLERANGE|ANYCOMPATIBLEMULTIRANGE|CSTRING|ANY|RECORD|TRIGGER|VOID|UNKNOWN)', stripped, re.IGNORECASE):
        return True
    return False

files = sorted([f for f in os.listdir(INPUT_DIR) if f.endswith('.sql') and not f.startswith('clean')])
print(f"Cleaning {len(files)} migration files...")

for filename in files:
    filepath = os.path.join(INPUT_DIR, filename)
    with open(filepath, 'r') as f:
        lines = f.readlines()
    
    # Strategy: use a state machine to track whether we're inside a SQL block
    # SQL blocks start with SQL keywords and end with semicolons
    # Prose lines outside SQL blocks are removed
    
    cleaned_lines = []
    in_dollar_quote = False
    in_sql_block = False
    paren_depth = 0
    
    for line in lines:
        stripped = line.strip()
        
        # Track dollar-quoted strings ($$...$$)
        dollar_count = stripped.count('$$')
        if dollar_count % 2 == 1:
            in_dollar_quote = not in_dollar_quote
        
        if in_dollar_quote:
            cleaned_lines.append(line)
            continue
        
        # Track parenthesis depth
        paren_depth += stripped.count('(') - stripped.count(')')
        paren_depth = max(0, paren_depth)
        
        if in_sql_block:
            cleaned_lines.append(line)
            if stripped.endswith(';') and paren_depth == 0:
                in_sql_block = False
            continue
        
        # Check if this line starts a SQL block
        if stripped.startswith('--') or not stripped:
            cleaned_lines.append(line)
            continue
        
        if SQL_STARTERS.match(stripped):
            in_sql_block = True
            cleaned_lines.append(line)
            if stripped.endswith(';') and paren_depth == 0:
                in_sql_block = False
            continue
        
        # Skip prose lines
        # (don't add to cleaned_lines)
    
    # Write cleaned file
    out_path = os.path.join(OUTPUT_DIR, filename)
    with open(out_path, 'w') as f:
        f.writelines(cleaned_lines)
    
    original_lines = len(lines)
    clean_lines = len(cleaned_lines)
    removed = original_lines - clean_lines
    print(f"  {filename}: {original_lines} → {clean_lines} lines (removed {removed} prose lines)")

print(f"\nDone. Cleaned files in: {OUTPUT_DIR}")
