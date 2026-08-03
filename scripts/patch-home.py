"""
Patch Home.tsx to:
1. Add AppLayout import
2. Remove sticky nav (lines 79-120, 0-indexed 78-119)
3. Remove inline footer (lines 517-533, 0-indexed 516-532)
4. Wrap content in AppLayout instead of bare div
5. Remove outer min-h-screen div wrapper (AppLayout provides it)
"""
import re

with open("client/src/pages/Home.tsx", "r") as f:
    content = f.read()

# 1. Add AppLayout import after the first import line
if 'import AppLayout' not in content:
    content = content.replace(
        'import { useState } from "react";',
        'import { useState } from "react";\nimport AppLayout from "@/components/AppLayout";'
    )
    print("✓ Added AppLayout import")

# 2. Remove the sticky nav block (lines 79-120 in original)
# Pattern: from the nav comment to </nav>
nav_pattern = r'\s*\{/\* ── Top Nav ── \*/\}\s*<nav className="sticky top-0[^>]*>.*?</nav>'
content_new = re.sub(nav_pattern, '', content, flags=re.DOTALL)
if content_new != content:
    print("✓ Removed sticky nav block")
    content = content_new
else:
    print("⚠ Could not remove sticky nav block via regex")

# 3. Remove the inline footer block
footer_pattern = r'\s*\{/\* ── Footer ── \*/\}\s*<footer[^>]*>.*?</footer>'
content_new = re.sub(footer_pattern, '', content, flags=re.DOTALL)
if content_new != content:
    print("✓ Removed inline footer block")
    content = content_new
else:
    print("⚠ Could not remove footer block via regex")

# 4. Replace outer div with AppLayout wrapper
content = content.replace(
    '<div className="min-h-screen bg-background">',
    '<AppLayout>'
)
content = content.replace(
    '    </div>\n  );\n}',
    '    </AppLayout>\n  );\n}'
)
print("✓ Replaced outer div with AppLayout")

with open("client/src/pages/Home.tsx", "w") as f:
    f.write(content)

print(f"Done. New line count: {len(content.splitlines())}")
