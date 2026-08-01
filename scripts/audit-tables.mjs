import { getDb } from '../server/db.js';
const db = await getDb();
if (!db) { console.log('no db'); process.exit(1); }
const tables = [
  'taxonomy_categories','ckm_jurisdictions','ckm_organisations','ckm_workflows',
  'ckm_workflow_steps','ckm_laws','ckm_locations','ckm_contacts','ckm_life_events',
  'ckm_services','ckm_knowledge_articles','udre_decisions','udre_rules',
  'udre_emergency_rules','pcp_feature_flags','pcp_announcements','pcp_config',
  'gov_sources','ops_entity_status','institution_county_offices',
  'journey_templates','journey_nodes','opportunities'
];
for (const t of tables) {
  try {
    const [r] = await db.execute(`SELECT COUNT(*) n FROM \`${t}\``);
    console.log(`${t}:${r[0].n}`);
  } catch(e) {
    console.log(`${t}:ERR`);
  }
}
process.exit(0);
