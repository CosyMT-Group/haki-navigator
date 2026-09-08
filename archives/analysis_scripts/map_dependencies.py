import os
import re
import json

def map_dependencies():
    root_dir = '/home/ubuntu/haki-navigator'
    with open(os.path.join(root_dir, 'all_symbols.json'), 'r') as f:
        all_symbols = json.load(f)
    
    # Flatten symbols for easy lookup: symbol_name -> list of files that export it
    symbol_to_files = {}
    for file_path, symbols in all_symbols.items():
        for sym in symbols:
            name = sym['name']
            if name not in symbol_to_files:
                symbol_to_files[name] = []
            symbol_to_files[name].append(file_path)

    dependencies = {} # file_path -> list of symbols it imports and from where

    for root, dirs, files in os.walk(root_dir):
        if 'node_modules' in root or '.git' in root:
            continue
            
        for file in files:
            if file.endswith(('.ts', '.tsx')):
                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, root_dir)
                
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                    
                    # Regex for imports
                    # import { a, b } from 'path'
                    # import a from 'path'
                    import_pattern = r'import\s+({[^}]+}|[a-zA-Z0-9_]+|\*\s+as\s+[a-zA-Z0-9_]+)\s+from\s+[\'"]([^\'"]+)[\'"]'
                    matches = re.finditer(import_pattern, content)
                    
                    file_deps = []
                    for match in matches:
                        imported = match.group(1).strip()
                        source = match.group(2)
                        
                        # Handle { a, b }
                        if imported.startswith('{'):
                            names = imported.strip('{}').split(',')
                            for name in names:
                                name = name.strip().split(' as ')[-1]
                                if name:
                                    file_deps.append({'symbol': name, 'source': source})
                        else:
                            # Handle default or * as
                            name = imported.split(' as ')[-1]
                            file_deps.append({'symbol': name, 'source': source})
                    
                    if file_deps:
                        dependencies[rel_path] = file_deps

    with open(os.path.join(root_dir, 'dependency_graph.json'), 'w') as f:
        json.dump(dependencies, f, indent=2)

if __name__ == '__main__':
    map_dependencies()
