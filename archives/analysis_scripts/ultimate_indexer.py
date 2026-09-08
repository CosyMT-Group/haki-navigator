import os
import re
import json

ROOT_DIR = '/home/ubuntu/haki-navigator'

def get_file_type(rel_path):
    if rel_path.startswith('client/src/pages'): return 'Page'
    if rel_path.startswith('client/src/components'): return 'Component'
    if rel_path.startswith('client/src/hooks'): return 'Hook'
    if rel_path.startswith('client/src/contexts'): return 'Context'
    if rel_path.startswith('server/routers'): return 'Router'
    if rel_path.startswith('server/_core'): return 'Core'
    if rel_path.startswith('shared'): return 'Shared'
    if rel_path.endswith('.sql'): return 'Migration'
    return 'Other'

def extract_metadata(file_path):
    rel_path = os.path.relpath(file_path, ROOT_DIR)
    metadata = {
        'path': rel_path,
        'type': get_file_type(rel_path),
        'exports': [],
        'imports': [],
        'env_vars': [],
    }
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            content = "".join(lines)
            
            # Exports
            for i, line in enumerate(lines):
                # export const name = ...
                match = re.search(r'export\s+(const|let|var|function|class|type|interface|enum)\s+([a-zA-Z0-9_]+)', line)
                if match:
                    metadata['exports'].append({
                        'name': match.group(2),
                        'type': match.group(1),
                        'line': i + 1
                    })
                
                # export default name
                match = re.search(r'export\s+default\s+([a-zA-Z0-9_]+)', line)
                if match and match.group(1) not in ['function', 'class']:
                    metadata['exports'].append({
                        'name': match.group(1),
                        'type': 'default',
                        'line': i + 1
                    })

                # export default function name()
                match = re.search(r'export\s+default\s+(function|class)\s+([a-zA-Z0-9_]+)', line)
                if match:
                    metadata['exports'].append({
                        'name': match.group(2),
                        'type': f'default_{match.group(1)}',
                        'line': i + 1
                    })

            # Imports
            import_matches = re.finditer(r'import\s+({[^}]+}|[a-zA-Z0-9_]+|\*\s+as\s+[a-zA-Z0-9_]+)\s+from\s+[\'"]([^\'"]+)[\'"]', content)
            for match in import_matches:
                imported = match.group(1).strip()
                source = match.group(2)
                if imported.startswith('{'):
                    names = imported.strip('{}').split(',')
                    for name in names:
                        name = name.strip().split(' as ')[-1]
                        if name: metadata['imports'].append({'symbol': name, 'source': source})
                else:
                    name = imported.split(' as ')[-1]
                    metadata['imports'].append({'symbol': name, 'source': source})

            # Env Vars
            env_matches = re.findall(r'process\.env\.([a-zA-Z0-9_]+)', content)
            metadata['env_vars'] = list(set(env_matches))

    except Exception as e:
        print(f"Error reading {file_path}: {e}")

    return metadata

def main():
    inventory = []
    for root, dirs, files in os.walk(ROOT_DIR):
        if any(x in root for x in ['node_modules', '.git', 'dist', 'build']):
            continue
        for file in files:
            if file.endswith(('.ts', '.tsx', '.js', '.jsx', '.sql')):
                file_path = os.path.join(root, file)
                inventory.append(extract_metadata(file_path))
    
    # Scripts from package.json
    pkg_path = os.path.join(ROOT_DIR, 'package.json')
    scripts = {}
    if os.path.exists(pkg_path):
        with open(pkg_path, 'r') as f:
            pkg = json.load(f)
            scripts = pkg.get('scripts', {})

    result = {
        'inventory': inventory,
        'scripts': scripts
    }
    
    with open(os.path.join(ROOT_DIR, 'ultimate_inventory.json'), 'w') as f:
        json.dump(result, f, indent=2)

if __name__ == '__main__':
    main()
