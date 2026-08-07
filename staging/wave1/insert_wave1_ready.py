#!/usr/bin/env python3
"""HAKI Wave 1 additive loader.

Default behavior is read-only dry-run. A live insert requires --apply-live and
DIRECTORY_DATABASE_URL. The script never prints the database URL and refuses
to load the KNH legal-source holdout.
"""

import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import psycopg2
from psycopg2.extras import Json, RealDictCursor

BATCH_ID = 'haki-wave1-2026-08-07'
PAYLOAD = Path('/home/ubuntu/wave1_ready_payload.json')
STAGING_SQL = Path('/home/ubuntu/haki-navigator/staging/wave1/0013_wave1_business_profiles_staging.sql')
REQUIRED = {'name', 'slug', 'category', 'area', 'verificationStatus', 'websiteUrl'}
READINESS = 'ready'


def normalize_key(value: str) -> str:
    return re.sub(r'[^a-z0-9]+', '', (value or '').lower())


def source_hosts(urls):
    hosts = set()
    for value in urls or []:
        parsed = urlparse(value)
        if parsed.scheme != 'https' or not parsed.hostname:
            raise ValueError(f'official source must be HTTPS: {value}')
        hosts.add(parsed.hostname.lower().removeprefix('www.'))
    return sorted(hosts)


def load_payload():
    payload = json.loads(PAYLOAD.read_text())
    if payload.get('database_population_performed'):
        raise ValueError('payload is marked as already populated; refuse to reuse it')
    records = payload.get('records', [])
    if len(records) != 9:
        raise ValueError(f'expected 9 ready records, found {len(records)}')
    slugs = [record['slug'] for record in records]
    if len(slugs) != len(set(slugs)):
        raise ValueError('duplicate candidate slugs in payload')
    for record in records:
        missing = REQUIRED - set(record)
        if missing:
            raise ValueError(f"{record.get('name')}: missing fields {sorted(missing)}")
        if record.get('verificationStatus') != 'verified':
            raise ValueError(f"{record['name']}: only verified records may be loaded")
        if not record.get('officialWebsiteVerification'):
            raise ValueError(f"{record['name']}: missing dated source note")
        if record.get('rating') not in (None, 0) or record.get('reviewCount') not in (None, 0):
            raise ValueError(f"{record['name']}: fabricated metric guard failed")
        source_hosts([record['websiteUrl']] + re.findall(r'https://[^ ;]+', record['officialWebsiteVerification']))
    return payload, records


def sql_value(value):
    return Json(value) if isinstance(value, (dict, list)) else value


def row_for_deployed(record, deployed_columns):
    row = {key: value for key, value in record.items() if key in deployed_columns}
    ignored = sorted(set(record) - set(row))
    return row, ignored


def print_report(report):
    print(json.dumps(report, indent=2, default=str, ensure_ascii=False))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply-live', action='store_true', help='explicitly apply the additive insert; default is dry-run')
    parser.add_argument('--batch-id', default=BATCH_ID)
    args = parser.parse_args()
    if args.batch_id != BATCH_ID:
        raise SystemExit('unexpected batch id')

    payload, records = load_payload()
    conn_url = os.environ.get('DIRECTORY_DATABASE_URL')
    if args.apply_live and not conn_url:
        raise SystemExit('DIRECTORY_DATABASE_URL is required for --apply-live')

    if not args.apply_live:
        report = {
            'mode': 'dry-run',
            'batch_id': BATCH_ID,
            'candidate_count': len(records),
            'holdout_count': len(payload.get('holdout', [])),
            'holdouts': payload.get('holdout', []),
            'candidate_slugs': [r['slug'] for r in records],
            'source_guard': 'passed',
            'database_mutation': False,
            'message': 'No database connection opened. Re-run with --apply-live only after reviewing the payload and migration.'
        }
        print_report(report)
        return 0

    conn = psycopg2.connect(conn_url, connect_timeout=10, sslmode='require')
    conn.autocommit = False
    cur = conn.cursor(cursor_factory=RealDictCursor)
    inserted = []
    skipped = []
    ignored_fields = {}
    try:
        cur.execute('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE')
        cur.execute('''
          SELECT column_name
          FROM information_schema.columns
          WHERE table_schema='public' AND table_name='business_profiles'
        ''')
        deployed = {row['column_name'] for row in cur.fetchall()}
        missing = REQUIRED - deployed
        if missing:
            raise RuntimeError(f'missing deployed required columns: {sorted(missing)}')

        cur.execute('''
          SELECT id, "name", slug, "websiteUrl", "verificationStatus"
          FROM public.business_profiles
        ''')
        live_rows = cur.fetchall()
        existing_slugs = {row['slug'] for row in live_rows}
        existing_names = {normalize_key(row['name']): row for row in live_rows}

        cur.execute('''
          INSERT INTO public.business_profile_staging_batches
            (batch_id, description, source_matrix, status)
          VALUES (%s, %s, %s, 'prepared')
          ON CONFLICT (batch_id) DO UPDATE
            SET description = EXCLUDED.description,
                source_matrix = EXCLUDED.source_matrix
        ''', (
            BATCH_ID,
            'Nine ready, source-verified Wave 1 Kenyan organization candidates; KNH held out.',
            payload.get('source_matrix', 'wave1_verified_matrix.json'),
        ))

        for record in records:
            slug = record['slug']
            name_key = normalize_key(record['name'])
            if slug in existing_slugs:
                skipped.append({'name': record['name'], 'slug': slug, 'reason': 'existing_slug'})
                continue
            if name_key in existing_names:
                skipped.append({'name': record['name'], 'slug': slug, 'reason': 'normalized_name_collision', 'live_id': existing_names[name_key]['id']})
                continue
            source_urls = re.findall(r'https://[^ ;]+', record['officialWebsiteVerification'])
            cur.execute('''
              INSERT INTO public.business_profile_staging_records
                (batch_id, record_key, candidate_name, candidate_slug,
                 candidate_payload, source_urls, source_verified_at,
                 source_confidence, readiness_status)
              VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'ready')
              ON CONFLICT (batch_id, record_key) DO UPDATE SET
                candidate_name = EXCLUDED.candidate_name,
                candidate_slug = EXCLUDED.candidate_slug,
                candidate_payload = EXCLUDED.candidate_payload,
                source_urls = EXCLUDED.source_urls,
                source_verified_at = EXCLUDED.source_verified_at,
                source_confidence = EXCLUDED.source_confidence,
                readiness_status = 'ready',
                skipped_reason = NULL
            ''', (
                BATCH_ID, record['acronym'], record['name'], slug,
                Json(record), Json(source_urls), datetime.now(timezone.utc), 'high'
            ))
            row, ignored = row_for_deployed(record, deployed)
            if ignored:
                ignored_fields[slug] = ignored
            columns = list(row)
            values = [sql_value(row[column]) for column in columns]
            quoted = ', '.join('"' + column.replace('"', '""') + '"' for column in columns)
            placeholders = ', '.join(['%s'] * len(values))
            cur.execute(
                f'''INSERT INTO public.business_profiles ({quoted})
                    VALUES ({placeholders})
                    ON CONFLICT (slug) DO NOTHING
                    RETURNING id, "name", slug''',
                values,
            )
            result = cur.fetchone()
            if result:
                inserted.append(dict(result))
                existing_slugs.add(slug)
                existing_names[name_key] = result
                cur.execute('''
                  UPDATE public.business_profile_staging_records
                  SET readiness_status = 'inserted', inserted_business_profile_id = %s, inserted_at = now()
                  WHERE batch_id = %s AND record_key = %s
                ''', (result['id'], BATCH_ID, record['acronym']))
            else:
                skipped.append({'name': record['name'], 'slug': slug, 'reason': 'conflict_at_insert'})
                cur.execute('''
                  UPDATE public.business_profile_staging_records
                  SET readiness_status = 'skipped', skipped_reason = 'conflict_at_insert'
                  WHERE batch_id = %s AND record_key = %s
                ''', (BATCH_ID, record['acronym']))

        status = 'applied' if not skipped else 'partially_applied'
        cur.execute('''
          UPDATE public.business_profile_staging_batches
          SET status = %s, applied_at = now()
          WHERE batch_id = %s
        ''', (status, BATCH_ID))
        conn.commit()
        report = {
            'mode': 'apply-live',
            'batch_id': BATCH_ID,
            'candidate_count': len(records),
            'inserted_count': len(inserted),
            'skipped_count': len(skipped),
            'inserted': inserted,
            'skipped': skipped,
            'ignored_fields_by_slug': ignored_fields,
            'transaction_committed': True,
            'holdouts': payload.get('holdout', []),
        }
        print_report(report)
        return 0
    except Exception:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()


if __name__ == '__main__':
    sys.exit(main())
