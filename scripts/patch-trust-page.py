"""
Patch TrustIntelligenceDashboardPage.tsx:
- Already has AppLayout import
- Needs to wrap all 3 return statements in AppLayout
- Replace bare div wrappers with AppLayout
"""
import re

filepath = "client/src/pages/TrustIntelligenceDashboardPage.tsx"

with open(filepath, "r") as f:
    content = f.read()

# Replace loading state div wrapper
content = content.replace(
    '      <div className="min-h-screen bg-gray-50 flex items-center justify-center">\n        <div className="text-center">\n          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />\n          <p className="text-gray-500 text-sm">Loading trust intelligence…</p>\n        </div>\n      </div>',
    '      <AppLayout>\n        <div className="flex items-center justify-center min-h-[60vh]">\n          <div className="text-center">\n            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />\n            <p className="text-muted-foreground text-sm">Loading trust intelligence…</p>\n          </div>\n        </div>\n      </AppLayout>'
)

# Replace error state div wrapper
content = content.replace(
    '      <div className="min-h-screen bg-gray-50 flex items-center justify-center">\n        <div className="text-center max-w-sm mx-auto px-4">',
    '      <AppLayout>\n        <div className="flex items-center justify-center min-h-[60vh]">\n        <div className="text-center max-w-sm mx-auto px-4">'
)

# Fix the closing of error state (add extra closing div and AppLayout)
content = content.replace(
    '          </a>\n        </div>\n      </div>\n    );\n  }\n  return (',
    '          </a>\n        </div>\n        </div>\n      </AppLayout>\n    );\n  }\n  return ('
)

# Replace main return div wrapper
content = content.replace(
    '    <div className="min-h-screen bg-gray-50">',
    '    <AppLayout>'
)

# Find and replace the closing </div> before ); } at end
# The main return closes with </div>\n  );\n}
lines = content.split('\n')
# Find the last </div> before ); and replace with </AppLayout>
for i in range(len(lines)-1, -1, -1):
    if lines[i].strip() == '</div>' and i+1 < len(lines) and lines[i+1].strip() in ('  );', ');'):
        lines[i] = lines[i].replace('</div>', '</AppLayout>')
        print(f"✓ Replaced closing </div> at line {i+1} with </AppLayout>")
        break

content = '\n'.join(lines)

with open(filepath, "w") as f:
    f.write(content)

print(f"Done. Lines: {len(content.splitlines())}")
