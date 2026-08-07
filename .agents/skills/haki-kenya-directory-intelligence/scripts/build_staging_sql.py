#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
from datetime import date

PROFILE_COLUMNS = [
    'name','tradingName','slug','category','area','county','town','physicalAddress',
    'description','organizationType','legalStatus','registrationStatus','country','acronym',
    'industry','subcategory','websiteUrl','contactPhone','contactEmail','verificationStatus',
    'officialWebsiteVerification','licenses','missionVision','rating','reviewCount','claimStatus'
]

def sql(value):
    if value is None: return 'NULL'
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    return "'" + str(value).replace("'", "''") + "'"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('payload', type=Path)
    parser.add_argument('--out-dir', type=Path, default=Path('.'))
    args = parser.parse_args()
    payload = json.loads(args.payload.read_text())
    batch = payload['batch_id']
    records = payload.get('records', [])
    args.out_dir.mkdir(parents=True, exist_ok=True)
    migration = [
        '-- Generated HAKI staging migration; no business_profiles inserts.', 'BEGIN;',
        'CREATE TABLE IF NOT EXISTS public.business_profile_staging_batches (batch_id varchar(128) PRIMARY KEY, description text NOT NULL, source_matrix text NOT NULL, status varchar(32) NOT NULL DEFAULT \'prepared\', created_at timestamp NOT NULL DEFAULT now(), applied_at timestamp, rolled_back_at timestamp);',
        'CREATE TABLE IF NOT EXISTS public.business_profile_staging_records (batch_id varchar(128) NOT NULL REFERENCES public.business_profile_staging_batches(batch_id) ON DELETE CASCADE, record_key varchar(255) NOT NULL, candidate_name varchar(255) NOT NULL, candidate_slug varchar(255) NOT NULL, candidate_payload json NOT NULL, source_urls json NOT NULL, source_verified_at timestamp NOT NULL, source_confidence varchar(32) NOT NULL, readiness_status varchar(32) NOT NULL DEFAULT \'ready\', inserted_business_profile_id integer, inserted_at timestamp, skipped_reason text, PRIMARY KEY(batch_id, record_key), UNIQUE(batch_id, candidate_slug));',
        f"INSERT INTO public.business_profile_staging_batches (batch_id, description, source_matrix, status) VALUES ({sql(batch)}, {sql('Generated additive HAKI organization batch')}, {sql(payload.get('source_matrix',''))}, 'prepared') ON CONFLICT(batch_id) DO UPDATE SET description=EXCLUDED.description, source_matrix=EXCLUDED.source_matrix;"
    ]
    for record in records:
        migration.append(f"INSERT INTO public.business_profile_staging_records (batch_id, record_key, candidate_name, candidate_slug, candidate_payload, source_urls, source_verified_at, source_confidence, readiness_status) VALUES ({sql(batch)}, {sql(record['slug'])}, {sql(record['name'])}, {sql(record['slug'])}, {sql(record)}::json, {sql(record.get('sourceUrls', []))}::json, {sql(record.get('sourceVerifiedAt', date.today().isoformat()))}, {sql(record.get('sourceConfidence','high'))}, 'ready') ON CONFLICT(batch_id, record_key) DO UPDATE SET candidate_payload=EXCLUDED.candidate_payload, source_urls=EXCLUDED.source_urls, source_verified_at=EXCLUDED.source_verified_at, source_confidence=EXCLUDED.source_confidence, readiness_status='ready';")
    migration.append('COMMIT;')
    inserts = ['-- Generated explicit inserts; review and authorize separately.', 'BEGIN;']
    for record in records:
        values = []
        for col in PROFILE_COLUMNS:
            value = record.get(col)
            if col == 'licenses': values.append(sql(value) + '::json')
            elif col in ('rating','reviewCount'): values.append(str(value if value is not None else 0))
            else: values.append(sql(value))
        cols = ', '.join('"'+c+'"' for c in PROFILE_COLUMNS)
        inserts.append(f"INSERT INTO public.business_profiles ({cols}) SELECT {', '.join(values)} WHERE NOT EXISTS (SELECT 1 FROM public.business_profiles WHERE slug={sql(record['slug'])});")
    inserts.append('COMMIT;')
    (args.out_dir/'staging_migration.sql').write_text('\n'.join(migration)+'\n')
    (args.out_dir/'profile_inserts.sql').write_text('\n'.join(inserts)+'\n')
    print(json.dumps({'batch_id': batch, 'record_count': len(records), 'migration': str(args.out_dir/'staging_migration.sql'), 'inserts': str(args.out_dir/'profile_inserts.sql'), 'database_mutation': False}, indent=2))

if __name__ == '__main__': main()
