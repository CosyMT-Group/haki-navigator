#!/usr/bin/env python3
import argparse
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

ALLOWED_STATUSES = {
    'new_candidate', 'source_hold', 'legal_hold', 'contact_hold',
    'ready_for_staging', 'verified', 'verified_with_legal_followup',
    'partial_contact_followup', 'partial_email_hold', 'inserted', 'skipped'
}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('input', type=Path)
    parser.add_argument('--records-key', default='organizations')
    args = parser.parse_args()
    payload = json.loads(args.input.read_text())
    records = payload.get(args.records_key, payload if isinstance(payload, list) else [])
    errors = []
    seen = set()
    for index, record in enumerate(records):
        label = record.get('name') or record.get('candidate_name') or f'record_{index}'
        slug = record.get('slug') or record.get('candidate_slug')
        if not record.get('name') and not record.get('candidate_name'):
            errors.append(f'{label}: missing name')
        if slug:
            if slug in seen:
                errors.append(f'{label}: duplicate slug {slug}')
            seen.add(slug)
        urls = record.get('source_urls') or record.get('sourceUrls') or []
        if isinstance(record.get('official_website'), str):
            urls = urls + [record['official_website']]
        if not urls:
            errors.append(f'{label}: no source URLs')
        for url in urls:
            parsed = urlparse(url)
            if parsed.scheme != 'https' or not parsed.netloc:
                errors.append(f'{label}: malformed/non-HTTPS source {url}')
        status = record.get('verification_status') or record.get('verificationStatus')
        if status and status not in ALLOWED_STATUSES:
            errors.append(f'{label}: unsupported status {status}')
        if record.get('rating') not in (None, 0, 0.0):
            errors.append(f'{label}: non-zero rating requires independent evidence')
        if record.get('reviewCount') not in (None, 0):
            errors.append(f'{label}: non-zero reviewCount requires independent evidence')
        registration = record.get('registration_number')
        if registration and registration not in ('NOT_PUBLIC', 'NOT_PUBLIC_ON_REVIEWED_PAGE'):
            errors.append(f'{label}: registration number must be source-backed or NOT_PUBLIC')
    result = {'record_count': len(records), 'unique_slug_count': len(seen), 'error_count': len(errors), 'errors': errors, 'valid': not errors}
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0 if not errors else 1

if __name__ == '__main__':
    sys.exit(main())
