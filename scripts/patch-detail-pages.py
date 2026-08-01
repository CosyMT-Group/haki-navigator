"""
Patch WorkflowDetail.tsx and OrganisationDetail.tsx:
- Wrap error return and main return in AppLayout
"""
import re

def patch_detail_page(filepath, entity_name, back_href, back_label):
    with open(filepath, "r") as f:
        content = f.read()
    
    # Wrap error return
    old_error = f'      <div className="max-w-3xl mx-auto px-4 py-16 text-center">'
    new_error = f'      <AppLayout>\n      <div className="max-w-3xl mx-auto px-4 py-16 text-center">'
    
    # Find the closing of the error return
    # Pattern: Button + closing divs + ); }
    old_error_close = '      </div>\n    );\n  }\n  return ('
    new_error_close = '      </div>\n      </AppLayout>\n    );\n  }\n  return ('
    
    content = content.replace(old_error, new_error, 1)
    content = content.replace(old_error_close, new_error_close, 1)
    
    # Wrap main return - replace the first <div className="max-w-3xl...py-8 space-y-6">
    old_main = '    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">'
    new_main = '    <AppLayout>\n    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">'
    content = content.replace(old_main, new_main, 1)
    
    # Find last closing div before ); }
    lines = content.split('\n')
    for i in range(len(lines)-1, -1, -1):
        if lines[i].strip() == '</div>' and i+1 < len(lines) and lines[i+1].strip() in ('  );', ');'):
            lines[i] = lines[i].replace('</div>', '</div>\n    </AppLayout>')
            print(f"  ✓ Added closing </AppLayout> at line {i+1}")
            break
    
    content = '\n'.join(lines)
    
    with open(filepath, "w") as f:
        f.write(content)
    
    print(f"  ✓ Patched {filepath} ({len(content.splitlines())} lines)")

patch_detail_page(
    "client/src/pages/WorkflowDetail.tsx",
    "Workflow", "/knowledge/workflows", "Back to Knowledge Base"
)
patch_detail_page(
    "client/src/pages/OrganisationDetail.tsx",
    "Organisation", "/knowledge/organisations", "Back to Knowledge Base"
)

print("Done.")
