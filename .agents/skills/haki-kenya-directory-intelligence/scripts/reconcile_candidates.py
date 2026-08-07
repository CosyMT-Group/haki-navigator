#!/usr/bin/env python3
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlparse


def norm(value):
    return re.sub(r'[^a-z0-9]+', '', (value or '').lower())


def host(value):
    parsed = urlparse(value or '')
    return (parsed.netloc or '').lower().removeprefix('www.')


def records(payload, keys):
    if isinstance(payload, list):
        return payload
    for key in keys:
        if isinstance(payload.get(key), list):
            return payload[key]
    return []


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('candidates', type=Path)
    parser.add_argument('live_rows', type=Path)
    parser.add_argument('--output', type=Path, default=Path('reconciliation.json'))
    args = parser.parse_args()
    candidates = records(json.loads(args.candidates.read_text()), ('organizations', 'records'))
    live = records(json.loads(args.live_rows.read_text()), ('rows', 'business_profiles', 'records'))
    by_slug = {r.get('slug'): r for r in live if r.get('slug')}
    by_name = {}
    by_acronym = {}
    by_host = {}
    for row in live:
        by_name.setdefault(norm(row.get('name')), []).append(row)
        by_acronym.setdefault(norm(row.get('acronym')), []).append(row)
        by_host.setdefault(host(row.get('websiteUrl') or row.get('official_website')), []).append(row)
    decisions = []
    for candidate in candidates:
        name = candidate.get('name')
        slug = candidate.get('slug') or candidate.get('candidate_slug')
        acronym = candidate.get('acronym')
        website = candidate.get('official_website') or candidate.get('websiteUrl')
        if slug in by_slug:
            decision = 'exact_duplicate'
        elif norm(name) in by_name and norm(name):
            decision = 'normalized_name_duplicate'
        elif norm(acronym) and norm(acronym) in by_acronym:
            decision = 'acronym_review'
        elif host(website) and host(website) in by_host:
            decision = 'same_official_host_review'
        else:
            decision = 'new_candidate'
        decisions.append({'name': name, 'slug': slug, 'acronym': acronym, 'website_host': host(website), 'decision': decision})
    result = {'candidate_count': len(candidates), 'live_row_count': len(live), 'decisions': decisions, 'conflict_count': sum(d['decision'] != 'new_candidate' for d in decisions)}
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False))
    print(json.dumps(result, indent=2, ensure_ascii=False))

if __name__ == '__main__':
    main()
