import { getDb } from "../server/db";

async function main() {
  const db = await getDb();
  if (!db) { console.log("NO_DB"); return; }
  const tables = [
    "taxonomy_categories","ckm_jurisdictions","ckm_organisations","ckm_workflows",
    "ckm_workflow_steps","ckm_laws","ckm_locations","ckm_contacts","ckm_life_events",
    "ckm_services","ckm_knowledge_articles","udre_decisions","udre_rules",
    "udre_emergency_rules","pcp_feature_flags","pcp_announcements","pcp_config",
    "gov_sources","ops_entity_status","institution_county_offices",
    "journey_templates","journey_nodes","opportunities","notices","notice_sources",
    "founder_workspaces","roadmap_stages","roadmap_tasks","service_partners",
    "consultations","emergency_contacts"
  ];
  for (const t of tables) {
    try {
      const r = await (db as any).execute(`SELECT COUNT(*) n FROM "${t}"`);
      const count = r.rows?.[0]?.n ?? r[0]?.[0]?.n ?? "?";
      console.log(`${t}:${count}`);
    } catch(e: any) {
      console.log(`${t}:ERR`);
    }
  }
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
