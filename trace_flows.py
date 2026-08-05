import json
import os
import re

ROOT_DIR = '/home/ubuntu/haki-navigator'

def trace_flows():
    with open(os.path.join(ROOT_DIR, 'ultimate_inventory.json'), 'r') as f:
        inventory = json.load(f)['inventory']
    
    # Map symbols to files
    symbol_map = {}
    for item in inventory:
        for sym in item['exports']:
            symbol_map[sym['name']] = item['path']

    flows = {}
    hidden_capabilities = []

    for item in inventory:
        path = item['path']
        if path.startswith('client/src/pages'):
            page_name = os.path.basename(path).split('.')[0]
            flows[page_name] = {
                'components': [],
                'hooks': [],
                'apis': [],
            }
            
            # Find imports in this file
            for imp in item['imports']:
                sym = imp['symbol']
                source = imp['source']
                
                if 'components' in source:
                    flows[page_name]['components'].append(sym)
                elif 'hooks' in source or sym.startswith('use'):
                    flows[page_name]['hooks'].append(sym)
                elif 'trpc' in source:
                    # Look for API calls in the file content
                    try:
                        with open(os.path.join(ROOT_DIR, path), 'r') as f:
                            content = f.read()
                            # trpc.xxx.yyy.useQuery
                            api_calls = re.findall(r'trpc\.([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)', content)
                            for api in api_calls:
                                flows[page_name]['apis'].append(f"{api[0]}.{api[1]}")
                    except: pass

        # Phase 5: Hidden Discovery
        if path.endswith(('.tsx', '.ts')):
            try:
                with open(os.path.join(ROOT_DIR, path), 'r') as f:
                    content = f.read()
                    if 'display: "none"' in content or 'className="hidden"' in content:
                        hidden_capabilities.append({'file': path, 'type': 'Hidden UI'})
                    if 'localStorage.getItem' in content:
                        flags = re.findall(r'localStorage\.getItem\(["\']([^"\']+)["\']\)', content)
                        for flag in flags:
                            hidden_capabilities.append({'file': path, 'type': 'Feature Flag', 'name': flag})
                    # Commented out code detection (basic)
                    commented = re.findall(r'//\s*<Route', content)
                    if commented:
                        hidden_capabilities.append({'file': path, 'type': 'Commented Route'})
            except: pass

    result = {
        'flows': flows,
        'hidden': hidden_capabilities
    }
    
    with open(os.path.join(ROOT_DIR, 'flows_and_hidden.json'), 'w') as f:
        json.dump(result, f, indent=2)

if __name__ == '__main__':
    trace_flows()
