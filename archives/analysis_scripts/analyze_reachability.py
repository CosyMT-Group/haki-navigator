import json
import os

def analyze_reachability():
    root_dir = '/home/ubuntu/haki-navigator'
    
    with open(os.path.join(root_dir, 'all_symbols.json'), 'r') as f:
        all_symbols = json.load(f)
    with open(os.path.join(root_dir, 'dependency_graph.json'), 'r') as f:
        dependency_graph = json.load(f)

    # Define entry points
    entry_files = ['client/src/App.tsx', 'server/routers.ts', 'server/db.ts', 'client/src/main.tsx']
    
    reachable_files = set(entry_files)
    queue = list(entry_files)
    
    # Simple file-level reachability first
    # This is a bit complex because import paths are not always relative
    # We need to resolve them
    
    def resolve_path(current_file, import_path):
        if import_path.startswith('@/'):
            return os.path.join('client/src', import_path[2:]) + '.tsx' # heuristic
        if import_path.startswith('@shared/'):
            return os.path.join('shared', import_path[8:]) + '.ts'
        
        # Relative paths
        if import_path.startswith('.'):
            dir_name = os.path.dirname(current_file)
            resolved = os.path.normpath(os.path.join(dir_name, import_path))
            # Try extensions
            for ext in ['.ts', '.tsx', '/index.ts', '/index.tsx']:
                if os.path.exists(os.path.join(root_dir, resolved + ext)):
                    return resolved + ext
        return None

    while queue:
        current_file = queue.pop(0)
        if current_file in dependency_graph:
            for dep in dependency_graph[current_file]:
                resolved = resolve_path(current_file, dep['source'])
                if resolved and resolved not in reachable_files:
                    reachable_files.add(resolved)
                    queue.append(resolved)

    # Now check symbol reachability
    reachable_symbols = {} # file -> set of reachable symbols
    for file in reachable_files:
        if file in all_symbols:
            reachable_symbols[file] = [s['name'] for s in all_symbols[file]]

    # Unreachable files
    all_files = set(all_symbols.keys())
    unreachable_files = all_files - reachable_files
    
    # Dormant symbols: Exported from reachable files but never imported
    imported_symbols = set()
    for deps in dependency_graph.values():
        for dep in deps:
            imported_symbols.add(dep['symbol'])
            
    analysis = {
        'reachable_files': list(reachable_files),
        'unreachable_files': list(unreachable_files),
        'imported_symbols': list(imported_symbols)
    }

    with open(os.path.join(root_dir, 'reachability_analysis.json'), 'w') as f:
        json.dump(analysis, f, indent=2)

if __name__ == '__main__':
    analyze_reachability()
