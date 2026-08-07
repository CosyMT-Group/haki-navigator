#!/usr/bin/env python3
import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('input', type=Path)
    parser.add_argument('--expected', type=int, required=True)
    args = parser.parse_args()
    data = json.loads(args.input.read_text())
    rows = data.get('inserted_rows') or data.get('rows') or []
    duplicates = data.get('duplicate_names') or []
    checks = {
        'expected_count': len(rows) == args.expected,
        'all_verified': all((r.get('verificationStatus') or r.get('verification_status')) == 'verified' for r in rows),
        'source_notes_present': all(bool(r.get('officialWebsiteVerification') or r.get('official_website_verification')) for r in rows),
        'metrics_zero': all((r.get('rating') in (None, 0, 0.0) and r.get('reviewCount', r.get('review_count')) in (None, 0)) for r in rows),
        'no_duplicate_name_groups': len(duplicates) == 0,
    }
    result = {'row_count': len(rows), 'expected_count': args.expected, 'checks': checks, 'valid': all(checks.values())}
    print(json.dumps(result, indent=2, ensure_ascii=False))
    raise SystemExit(0 if result['valid'] else 1)

if __name__ == '__main__':
    main()
