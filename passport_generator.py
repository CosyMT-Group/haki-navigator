import os
import re
import json

ROOT_DIR = '/home/ubuntu/haki-navigator'

def extract_symbol_details(file_path, symbol):
    name = symbol['name']
    sym_type = symbol['type']
    line_num = symbol['line']
    
    details = {
        'name': name,
        'type': sym_type,
        'file': file_path,
        'line': line_num,
        'purpose': 'Pending Investigation',
        'inputs': 'N/A',
        'outputs': 'N/A',
        'reachability': 'Unknown',
        'status': 'Active',
    }
    
    try:
        with open(os.path.join(ROOT_DIR, file_path), 'r', encoding='utf-8') as f:
            lines = f.readlines()
            # Look for comments above the symbol
            comment = []
            for i in range(line_num - 2, -1, -1):
                l = lines[i].strip()
                if l.startswith('//') or l.startswith('*') or l.startswith('/*'):
                    comment.insert(0, l.strip('/* '))
                else:
                    break
            if comment:
                details['purpose'] = " ".join(comment)
            
            # Basic Input/Output extraction for functions
            if 'function' in sym_type or sym_type == 'const':
                line_content = lines[line_num - 1]
                # function name(a: type): out_type
                func_match = re.search(r'(?:function|const)\s+' + name + r'\s*(?:=\s*)?\(?([^)]*)\)?\s*(?::\s*([^={]+))?', line_content)
                if func_match:
                    details['inputs'] = func_match.group(1).strip() or 'None'
                    details['outputs'] = func_match.group(2).strip() if func_match.group(2) else 'Inferred'

    except Exception as e:
        pass
        
    return details

def main():
    with open(os.path.join(ROOT_DIR, 'ultimate_inventory.json'), 'r') as f:
        data = json.load(f)
    
    passports = []
    for item in data['inventory']:
        for sym in item['exports']:
            passports.append(extract_symbol_details(item['path'], sym))
            
    with open(os.path.join(ROOT_DIR, 'symbol_passports.json'), 'w') as f:
        json.dump(passports, f, indent=2)

if __name__ == '__main__':
    main()
