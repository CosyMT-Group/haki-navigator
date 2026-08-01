"""
Patch pages that are missing AppLayout:
- KnowledgeBase.tsx
- UniversalSearch.tsx
- WorkflowDetail.tsx
- OrganisationDetail.tsx
- OfflinePacks.tsx
- OrchestratorPage.tsx
- ContextIntakePage.tsx
- OrganisationTrustProfilePage.tsx
- TrustIntelligenceDashboardPage.tsx

Strategy: For each page, add AppLayout import and wrap the outermost return div in <AppLayout>.
"""
import re
import os

PAGES = [
    "client/src/pages/KnowledgeBase.tsx",
    "client/src/pages/UniversalSearch.tsx",
    "client/src/pages/WorkflowDetail.tsx",
    "client/src/pages/OrganisationDetail.tsx",
    "client/src/pages/OfflinePacks.tsx",
    "client/src/pages/OrchestratorPage.tsx",
    "client/src/pages/ContextIntakePage.tsx",
    "client/src/pages/OrganisationTrustProfilePage.tsx",
    "client/src/pages/TrustIntelligenceDashboardPage.tsx",
]

def add_applayout_import(content: str) -> str:
    """Add AppLayout import after the first import statement."""
    if 'import AppLayout' in content:
        return content
    # Find first import line
    match = re.search(r'^import .+;', content, re.MULTILINE)
    if match:
        insert_pos = match.end()
        return content[:insert_pos] + '\nimport AppLayout from "@/components/AppLayout";' + content[insert_pos:]
    return content

def wrap_return_in_applayout(content: str, filepath: str) -> str:
    """
    Wrap the outermost return value in <AppLayout>.
    Handles the common pattern where the last export default function
    returns a single root element.
    """
    # Find the last export default function
    # Strategy: find "return (" then wrap its content
    # We look for the pattern: return (\n    <div or return (<div
    # and replace the outermost div with AppLayout
    
    # Simple approach: find "  return (" in the main component and wrap
    # We'll replace the first return statement's opening tag with AppLayout
    # and find the matching closing tag
    
    lines = content.split('\n')
    
    # Find the main export function
    main_func_line = -1
    for i, line in enumerate(lines):
        if re.match(r'^export default function ', line):
            main_func_line = i
    
    if main_func_line == -1:
        print(f"  ⚠ Could not find export default function in {filepath}")
        return content
    
    # Find the return statement after main_func_line
    return_line = -1
    for i in range(main_func_line, len(lines)):
        if re.match(r'\s+return \(', lines[i]) or re.match(r'\s+return\($', lines[i]):
            return_line = i
            break
    
    if return_line == -1:
        print(f"  ⚠ Could not find return statement in {filepath}")
        return content
    
    # Find the first JSX element after return (
    first_jsx_line = -1
    for i in range(return_line + 1, len(lines)):
        stripped = lines[i].strip()
        if stripped.startswith('<') and not stripped.startswith('</') and not stripped.startswith('<!--'):
            first_jsx_line = i
            break
    
    if first_jsx_line == -1:
        print(f"  ⚠ Could not find first JSX element in {filepath}")
        return content
    
    # Get the tag name of the first JSX element
    first_tag_match = re.match(r'\s*<(\w+)', lines[first_jsx_line])
    if not first_tag_match:
        print(f"  ⚠ Could not parse first JSX tag in {filepath}")
        return content
    
    first_tag = first_tag_match.group(1)
    
    # Find the closing tag for the first element
    # Count depth
    depth = 0
    close_line = -1
    for i in range(first_jsx_line, len(lines)):
        line = lines[i]
        # Count opening tags (simplified)
        opens = len(re.findall(r'<' + first_tag + r'[\s>]', line))
        closes = len(re.findall(r'</' + first_tag + r'>', line))
        # Self-closing
        self_closes = len(re.findall(r'<' + first_tag + r'[^>]*/>', line))
        
        depth += opens - self_closes
        depth -= closes
        
        if i > first_jsx_line and depth <= 0:
            close_line = i
            break
    
    if close_line == -1:
        print(f"  ⚠ Could not find closing tag for <{first_tag}> in {filepath}")
        return content
    
    # Insert <AppLayout> before first_jsx_line and </AppLayout> after close_line
    indent = re.match(r'(\s*)', lines[first_jsx_line]).group(1)
    lines.insert(first_jsx_line, f'{indent}<AppLayout>')
    # After insertion, close_line is shifted by 1
    close_line += 1
    lines.insert(close_line + 1, f'{indent}</AppLayout>')
    
    print(f"  ✓ Wrapped return in AppLayout (tag: {first_tag}, lines {first_jsx_line+1}-{close_line+1})")
    return '\n'.join(lines)

for filepath in PAGES:
    if not os.path.exists(filepath):
        print(f"SKIP (not found): {filepath}")
        continue
    
    with open(filepath, 'r') as f:
        content = f.read()
    
    if 'AppLayout' in content:
        print(f"SKIP (already has AppLayout): {filepath}")
        continue
    
    print(f"Patching: {filepath}")
    content = add_applayout_import(content)
    content = wrap_return_in_applayout(content, filepath)
    
    with open(filepath, 'w') as f:
        f.write(content)
    
    print(f"  ✓ Written ({len(content.splitlines())} lines)")

print("\nDone.")
