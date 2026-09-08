import os
import re
import json

def db_forensic():
    root_dir = '/home/ubuntu/haki-navigator'
    schema_path = os.path.join(root_dir, 'drizzle/schema.ts')
    
    # Extract tables from schema.ts
    tables = []
    if os.path.exists(schema_path):
        with open(schema_path, 'r') as f:
            content = f.read()
            # export const users = pgTable("users", {
            table_matches = re.finditer(r'export\s+const\s+([a-zA-Z0-9_]+)\s+=\s+pgTable\(["\']([^"\']+)["\']', content)
            for match in table_matches:
                tables.append({'variable': match.group(1), 'name': match.group(2)})

    # Map table usage in routers
    router_dir = os.path.join(root_dir, 'server/routers')
    table_usage = {}
    for table in tables:
        table_usage[table['variable']] = []
        
    for root, dirs, files in os.walk(router_dir):
        for file in files:
            if file.endswith('.ts'):
                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, root_dir)
                with open(file_path, 'r') as f:
                    content = f.read()
                    for table in tables:
                        if table['variable'] in content:
                            table_usage[table['variable']].append(rel_path)

    # List migrations
    migrations = []
    mig_dirs = [os.path.join(root_dir, 'supabase/migrations'), os.path.join(root_dir, 'drizzle')]
    for mig_dir in mig_dirs:
        if os.path.exists(mig_dir):
            for file in os.listdir(mig_dir):
                if file.endswith('.sql'):
                    migrations.append(os.path.join(os.path.relpath(mig_dir, root_dir), file))

    forensic = {
        'tables': tables,
        'table_usage': table_usage,
        'migrations': sorted(migrations)
    }

    with open(os.path.join(root_dir, 'db_forensic.json'), 'w') as f:
        json.dump(forensic, f, indent=2)

if __name__ == '__main__':
    db_forensic()
