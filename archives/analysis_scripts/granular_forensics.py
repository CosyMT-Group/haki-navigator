import os
import re
import json

ROOT_DIR = '/home/ubuntu/haki-navigator'

def granular_forensics():
    with open(os.path.join(ROOT_DIR, 'ultimate_inventory.json'), 'r') as f:
        inventory = json.load(f)['inventory']
    
    db_forensics = {}
    api_forensics = {}
    component_forensics = {}
    hook_forensics = {}
    security_forensics = {
        'auth': [],
        'rls': [],
        'secrets': [],
    }

    for item in inventory:
        path = item['path']
        content = ""
        try:
            with open(os.path.join(ROOT_DIR, path), 'r') as f:
                content = f.read()
        except: continue

        # Phase 8: API Forensics
        if path.startswith('server/routers'):
            router_name = os.path.basename(path).split('.')[0]
            # .input(z.object({ ... }))
            endpoints = re.findall(r'([a-zA-Z0-9_]+):\s*(?:publicProcedure|protectedProcedure|adminProcedure)', content)
            api_forensics[router_name] = {
                'endpoints': endpoints,
                'auth_type': 'protected' if 'protectedProcedure' in content else 'public'
            }

        # Phase 9: Component Forensics
        if path.startswith('client/src/components'):
            comp_name = os.path.basename(path).split('.')[0]
            props = re.findall(r'interface\s+([a-zA-Z0-9_]+Props)', content)
            hooks = re.findall(r'use[A-Z][a-zA-Z0-9_]+', content)
            component_forensics[comp_name] = {
                'props': props,
                'hooks': list(set(hooks)),
            }

        # Phase 10: Hook Forensics
        if path.startswith('client/src/hooks') or 'hooks' in path:
            hook_name = os.path.basename(path).split('.')[0]
            side_effects = 'useEffect' in content or 'useMutation' in content
            hook_forensics[hook_name] = {
                'side_effects': side_effects,
            }

        # Phase 11: Security Forensics
        if 'auth' in content.lower() or 'permission' in content.lower():
            security_forensics['auth'].append(path)
        if 'ENABLE ROW LEVEL SECURITY' in content:
            security_forensics['rls'].append(path)
        if 'process.env.' in content:
            security_forensics['secrets'].append(path)

    result = {
        'db': db_forensics,
        'api': api_forensics,
        'component': component_forensics,
        'hook': hook_forensics,
        'security': security_forensics
    }
    
    with open(os.path.join(ROOT_DIR, 'granular_forensics.json'), 'w') as f:
        json.dump(result, f, indent=2)

if __name__ == '__main__':
    granular_forensics()
