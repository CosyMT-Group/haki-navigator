import os
import re
import json

def extract_exports(file_path):
    exports = []
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
        
        # Regex for common export patterns
        patterns = [
            r'export\s+(const|let|var|function|class|type|interface|enum)\s+([a-zA-Z0-9_]+)',
            r'export\s+default\s+([a-zA-Z0-9_]+)',
            r'export\s+default\s+(function|class)\s+([a-zA-Z0-9_]+)',
        ]
        
        for pattern in patterns:
            matches = re.finditer(pattern, content)
            for match in matches:
                if len(match.groups()) == 2:
                    exports.append({'type': match.group(1), 'name': match.group(2)})
                elif len(match.groups()) == 1:
                    exports.append({'type': 'default', 'name': match.group(1)})
        
        # Handle export { ... } blocks
        block_pattern = r'export\s+\{([^}]+)\}'
        block_matches = re.finditer(block_pattern, content)
        for match in block_matches:
            names = match.group(1).split(',')
            for name in names:
                name = name.strip().split(' as ')[-1] # handle 'a as b'
                if name:
                    exports.append({'type': 'named_block', 'name': name})

    return exports

def main():
    root_dir = '/home/ubuntu/haki-navigator'
    all_exports = {}
    
    for root, dirs, files in os.walk(root_dir):
        if 'node_modules' in root or '.git' in root:
            continue
            
        for file in files:
            if file.endswith(('.ts', '.tsx')):
                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, root_dir)
                exports = extract_exports(file_path)
                if exports:
                    all_exports[rel_path] = exports
                    
    with open('/home/ubuntu/haki-navigator/all_symbols.json', 'w') as f:
        json.dump(all_exports, f, indent=2)

if __name__ == '__main__':
    main()
