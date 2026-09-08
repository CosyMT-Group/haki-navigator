import json
import os

def generate_report():
    root_dir = '/home/ubuntu/haki-navigator'
    
    with open(os.path.join(root_dir, 'all_symbols.json'), 'r') as f:
        all_symbols = json.load(f)
    with open(os.path.join(root_dir, 'dependency_graph.json'), 'r') as f:
        dependency_graph = json.load(f)
    with open(os.path.join(root_dir, 'reachability_analysis.json'), 'r') as f:
        reachability = json.load(f)
    with open(os.path.join(root_dir, 'db_forensic.json'), 'r') as f:
        db_forensic = json.load(f)

    report = []
    report.append("# Haki Navigator: Master Symbol-Level Forensic Audit Report\n")
    
    # Section 1: Executive Summary
    report.append("## 1. Executive Summary\n")
    report.append("| Metric | Count |")
    report.append("| :--- | :--- |")
    report.append(f"| Total Files Scanned | {len(all_symbols)} |")
    report.append(f"| Reachable Files | {len(reachability['reachable_files'])} |")
    report.append(f"| Unreachable Files | {len(reachability['unreachable_files'])} |")
    report.append(f"| Total Database Tables | {len(db_forensic['tables'])} |")
    report.append(f"| Total SQL Migrations | {len(db_forensic['migrations'])} |")
    report.append("\n")

    # Section 2: Database Forensic
    report.append("## 2. Institutional Memory (Database Forensic)\n")
    report.append("### 2.1 Table Usage & Ownership")
    report.append("| Table Name | Drizzle Variable | Usage in Routers |")
    report.append("| :--- | :--- | :--- |")
    for table in db_forensic['tables']:
        usage = ", ".join([os.path.basename(u) for u in db_forensic['table_usage'].get(table['variable'], [])])
        report.append(f"| `{table['name']}` | `{table['variable']}` | {usage or 'None'} |")
    report.append("\n")

    # Section 3: The Dark Code (Dead Code Registry)
    report.append("## 3. The Dark Code Registry\n")
    report.append("### 3.1 Unreachable Files (No Import Path Found)")
    report.append("The following files are exported but never imported by any reachable entry point (App.tsx, routers.ts, etc.).")
    report.append("| File Path | Exported Symbols | Status |")
    report.append("| :--- | :--- | :--- |")
    for file in sorted(reachability['unreachable_files']):
        symbols = ", ".join([s['name'] for s in all_symbols.get(file, [])])
        report.append(f"| `{file}` | {symbols} | **Dead Code** |")
    report.append("\n")

    # Section 4: Symbol Passport (Sample)
    report.append("## 4. Symbol Passport (Core API Routers)\n")
    report.append("| File | Symbol | Type | Usage Count | Status |")
    report.append("| :--- | :--- | :--- | :--- | :--- |")
    
    # Count symbol usage
    symbol_usage = {}
    for deps in dependency_graph.values():
        for dep in deps:
            name = dep['symbol']
            symbol_usage[name] = symbol_usage.get(name, 0) + 1

    for file in sorted(all_symbols.keys()):
        if 'server/routers' in file:
            for sym in all_symbols[file]:
                count = symbol_usage.get(sym['name'], 0)
                status = "Active" if count > 0 or file in reachability['reachable_files'] else "Dormant"
                report.append(f"| `{file}` | `{sym['name']}` | {sym['type']} | {count} | {status} |")
    
    report.append("\n")

    # Section 5: Migration Audit
    report.append("## 5. Migration Audit\n")
    report.append("Total of 90+ migrations detected. The following are the most recent canonical migrations:")
    for mig in db_forensic['migrations'][-10:]:
        report.append(f"- `{mig}`")
    
    with open(os.path.join(root_dir, 'MASTER_SYMBOL_FORENSIC_REPORT.md'), 'w') as f:
        f.write("\n".join(report))

if __name__ == '__main__':
    generate_report()
