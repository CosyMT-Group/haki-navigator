/**
 * Seed Script: udre_emergency_rules
 * Populates the UDRE emergency rules table with all common Kenyan emergency
 * types, including immediate actions, primary contacts, safety protocols,
 * and recovery workflow slugs.
 *
 * Run: node scripts/seed-emergency-rules.mjs
 */
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection(process.env.DATABASE_URL);

const rules = [
  {
    emergencyType: "medical",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 999 (National Emergency) or 0800 720 999 (Kenya Red Cross)",
      "Do not move the person unless they are in immediate danger",
      "Keep the person conscious and calm",
      "Apply first aid if trained — stop bleeding, clear airway",
      "Send someone to flag down the ambulance at the road",
    ]),
    primaryContacts: JSON.stringify([
      { name: "National Emergency Line", number: "999", type: "emergency" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "ambulance" },
      { name: "Nairobi Hospital Emergency", number: "+254 20 284 5000", type: "hospital" },
      { name: "Aga Khan Hospital Emergency", number: "+254 20 366 2000", type: "hospital" },
      { name: "Kenyatta National Hospital", number: "+254 20 272 6300", type: "hospital" },
    ]),
    nearestFacilityType: "hospital",
    alternativeFacilityType: "dispensary",
    escalationPath: JSON.stringify([
      "Call 999 immediately",
      "If no ambulance within 10 minutes, transport to nearest hospital",
      "Notify next of kin",
      "File incident report at hospital",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not give food or water to an unconscious person",
      "Do not remove embedded objects",
      "Keep the person warm and still",
      "Monitor breathing and pulse",
    ]),
    evidenceGuidance: JSON.stringify([
      "Note time of incident",
      "Photograph injuries if safe to do so",
      "Collect names of witnesses",
      "Retain any medication bottles or substances involved",
    ]),
    recoveryWorkflowSlug: "hospital-admission-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "road_accident",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 999 (Police/Ambulance) or 0722 207 767 (NTSA Emergency)",
      "Switch on hazard lights and place warning triangles 50m from vehicle",
      "Do not move injured persons unless vehicle is on fire",
      "Administer first aid if trained",
      "Do not leave the scene — it is a criminal offence",
    ]),
    primaryContacts: JSON.stringify([
      { name: "National Emergency Line", number: "999", type: "emergency" },
      { name: "NTSA Emergency", number: "0722 207 767", type: "traffic" },
      { name: "Kenya Police", number: "999 / 112", type: "police" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "ambulance" },
    ]),
    nearestFacilityType: "hospital",
    alternativeFacilityType: "police",
    escalationPath: JSON.stringify([
      "Call 999 immediately",
      "Secure the scene with warning triangles",
      "Wait for police — do not move vehicles until police arrive",
      "Obtain police abstract (P3 form) within 24 hours",
      "Notify insurance company within 24 hours",
    ]),
    safetyProtocol: JSON.stringify([
      "Switch off vehicle engine to prevent fire",
      "Do not smoke near the accident scene",
      "Keep bystanders at a safe distance",
      "If vehicle is on fire, move all persons at least 100m away",
    ]),
    evidenceGuidance: JSON.stringify([
      "Photograph all vehicles, road markings, and damage",
      "Note registration plates of all vehicles involved",
      "Collect names and contacts of witnesses",
      "Note road conditions, weather, and time",
      "Obtain police OB (Occurrence Book) number",
    ]),
    recoveryWorkflowSlug: "road-accident-report-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "gbv",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 1195 (GBV Hotline — free, 24/7) or 0800 720 999",
      "Move to a safe location immediately",
      "Do not shower or change clothes if sexual violence occurred — preserve evidence",
      "Seek medical attention within 72 hours for post-exposure prophylaxis (PEP)",
      "You have the right to report to police — Gender Desk at any police station",
    ]),
    primaryContacts: JSON.stringify([
      { name: "GBV Hotline (Free, 24/7)", number: "1195", type: "crisis" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "support" },
      { name: "FIDA Kenya", number: "+254 20 271 5689", type: "legal" },
      { name: "Nairobi Women's Hospital GBV Recovery Centre", number: "+254 20 272 0000", type: "medical" },
      { name: "Kenya Police Gender Desk", number: "999", type: "police" },
    ]),
    nearestFacilityType: "hospital",
    alternativeFacilityType: "police",
    escalationPath: JSON.stringify([
      "Reach safety immediately",
      "Call 1195 for immediate counselling and referral",
      "Seek medical care within 72 hours",
      "Report to police Gender Desk (optional but recommended)",
      "Obtain P3 form from police for medical examination",
      "Access legal aid via FIDA or LSK",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not return to the perpetrator's location alone",
      "Inform a trusted person of your location",
      "Preserve all evidence — clothing, messages, photographs",
      "Block the perpetrator on all communication channels",
    ]),
    evidenceGuidance: JSON.stringify([
      "Preserve clothing in a paper bag (not plastic)",
      "Screenshot threatening messages before blocking",
      "Note dates, times, and locations of all incidents",
      "Identify witnesses if any",
    ]),
    recoveryWorkflowSlug: "gbv-report-and-support-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "fire",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 999 (Fire Brigade) immediately",
      "Evacuate all persons — do not use lifts",
      "Close doors behind you to slow fire spread",
      "Stay low if there is smoke — crawl to exit",
      "Do not re-enter the building for any reason",
    ]),
    primaryContacts: JSON.stringify([
      { name: "National Emergency / Fire Brigade", number: "999", type: "fire" },
      { name: "Nairobi City County Fire", number: "+254 20 222 2181", type: "fire" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "support" },
    ]),
    nearestFacilityType: "fire_station",
    alternativeFacilityType: "hospital",
    escalationPath: JSON.stringify([
      "Evacuate immediately — activate fire alarm",
      "Call 999",
      "Account for all persons at assembly point",
      "Do not re-enter until fire service clears the building",
      "Notify building management and insurance",
    ]),
    safetyProtocol: JSON.stringify([
      "Feel doors before opening — if hot, do not open",
      "If trapped, seal gaps under doors with clothing",
      "Signal from window to alert rescuers",
      "Do not jump unless instructed by fire service",
    ]),
    evidenceGuidance: JSON.stringify([
      "Photograph damage after fire service clears scene",
      "Preserve fire investigation access",
      "Document all lost property for insurance",
    ]),
    recoveryWorkflowSlug: "fire-incident-report-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "crime",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 999 (Kenya Police) or 112 (Emergency Line)",
      "Do not resist if being robbed — property can be replaced",
      "Move to a safe, public location",
      "Do not touch or disturb the crime scene",
      "Note descriptions of suspects: clothing, height, direction of escape",
    ]),
    primaryContacts: JSON.stringify([
      { name: "Kenya Police", number: "999", type: "police" },
      { name: "Emergency Line", number: "112", type: "emergency" },
      { name: "DCI Hotline", number: "0800 722 203", type: "investigation" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "support" },
    ]),
    nearestFacilityType: "police",
    alternativeFacilityType: "hospital",
    escalationPath: JSON.stringify([
      "Call 999 immediately",
      "Report to nearest police station within 24 hours",
      "Obtain OB (Occurrence Book) number",
      "File P3 form if physically assaulted",
      "Report to DCI if crime involves fraud or serious offences",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not pursue suspects",
      "Avoid handling evidence",
      "Stay in a group in public spaces",
      "Notify family of your location",
    ]),
    evidenceGuidance: JSON.stringify([
      "Note time, location, and description of incident",
      "Preserve CCTV footage requests to building management",
      "Screenshot any digital evidence (messages, transactions)",
      "Collect witness contacts",
    ]),
    recoveryWorkflowSlug: "crime-report-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "flood",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Move to higher ground immediately — do not wait",
      "Call 999 or Kenya Red Cross 0800 720 999",
      "Do not walk or drive through floodwater",
      "Disconnect electrical appliances if safe to do so",
      "Take emergency documents (ID, insurance) if evacuating",
    ]),
    primaryContacts: JSON.stringify([
      { name: "National Emergency Line", number: "999", type: "emergency" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "rescue" },
      { name: "Kenya Meteorological Department", number: "+254 20 567 4000", type: "information" },
      { name: "National Disaster Management Unit", number: "+254 20 271 7055", type: "disaster" },
    ]),
    nearestFacilityType: "rescue",
    alternativeFacilityType: "hospital",
    escalationPath: JSON.stringify([
      "Evacuate to designated flood shelter",
      "Register with Red Cross at shelter",
      "Report property damage to county government",
      "Apply for disaster relief through NDMU",
    ]),
    safetyProtocol: JSON.stringify([
      "Never drive through flooded roads — 15cm of water can sweep a car",
      "Boil all drinking water after flooding",
      "Watch for snakes displaced by floodwater",
      "Do not return home until authorities declare it safe",
    ]),
    evidenceGuidance: JSON.stringify([
      "Photograph property damage for insurance",
      "Document water level marks on walls",
      "List all damaged property with estimated values",
    ]),
    recoveryWorkflowSlug: "flood-relief-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "mental_health",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call Befrienders Kenya: 0722 178 177 (24/7 suicide crisis line)",
      "Stay with the person — do not leave them alone",
      "Listen without judgement — do not minimise their feelings",
      "Remove access to means of self-harm if safe to do so",
      "Call 999 if there is immediate risk to life",
    ]),
    primaryContacts: JSON.stringify([
      { name: "Befrienders Kenya (24/7)", number: "0722 178 177", type: "crisis" },
      { name: "Mathare Hospital", number: "+254 20 272 3031", type: "psychiatric" },
      { name: "Chiromo Hospital Group", number: "+254 20 272 5000", type: "psychiatric" },
      { name: "National Emergency Line", number: "999", type: "emergency" },
    ]),
    nearestFacilityType: "hospital",
    alternativeFacilityType: "hospital",
    escalationPath: JSON.stringify([
      "Call Befrienders Kenya immediately",
      "If immediate risk, call 999",
      "Transport to nearest psychiatric facility",
      "Notify next of kin",
      "Follow up with outpatient mental health services",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not leave the person alone",
      "Speak calmly and reassuringly",
      "Do not challenge or argue with their feelings",
      "Remove sharp objects, medications, and other means from reach",
    ]),
    evidenceGuidance: JSON.stringify([
      "Note any prior episodes or diagnoses",
      "List current medications",
      "Document any threats or statements made",
    ]),
    recoveryWorkflowSlug: "mental-health-support-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "lost_child",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 116 (Child Helpline — free, 24/7)",
      "Report immediately to the nearest police station",
      "Provide a recent photograph of the child",
      "Alert security personnel in the immediate area",
      "Do not leave the last known location — the child may return",
    ]),
    primaryContacts: JSON.stringify([
      { name: "Child Helpline Kenya (Free, 24/7)", number: "116", type: "child" },
      { name: "Kenya Police", number: "999", type: "police" },
      { name: "Missing Child Kenya", number: "+254 722 000 000", type: "ngo" },
    ]),
    nearestFacilityType: "police",
    alternativeFacilityType: "police",
    escalationPath: JSON.stringify([
      "Call 116 immediately",
      "Report to nearest police station — do not wait 24 hours",
      "Provide photo, description, and last known location",
      "Alert school, neighbours, and community",
      "File formal missing person report",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not publicise on social media without police advice",
      "Keep phone charged and accessible",
      "Designate a family member to stay at home in case child returns",
    ]),
    evidenceGuidance: JSON.stringify([
      "Provide most recent photograph",
      "Note clothing worn at time of disappearance",
      "List known friends and locations the child frequents",
      "Provide medical details if relevant",
    ]),
    recoveryWorkflowSlug: "missing-child-report-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "civil_unrest",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Move indoors immediately and away from windows",
      "Do not engage with crowds or security forces",
      "Call 999 only if in immediate danger",
      "Monitor Kenya Broadcasting Corporation (KBC) for official updates",
      "Avoid all affected areas until authorities declare them safe",
    ]),
    primaryContacts: JSON.stringify([
      { name: "National Emergency Line", number: "999", type: "emergency" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "support" },
      { name: "National Cohesion and Integration Commission", number: "+254 20 271 5390", type: "mediation" },
    ]),
    nearestFacilityType: "police",
    alternativeFacilityType: "hospital",
    escalationPath: JSON.stringify([
      "Shelter in place — lock doors and windows",
      "Call 999 if in immediate danger",
      "Evacuate only if instructed by authorities",
      "Register with Kenya Red Cross if displaced",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not take photographs of security forces",
      "Carry national ID at all times",
      "Avoid wearing red or green (political colours) during unrest",
      "Keep a 72-hour emergency kit ready",
    ]),
    evidenceGuidance: JSON.stringify([
      "Document injuries with photographs",
      "Note time and location of incidents",
      "Report human rights violations to KNCHR: 0800 720 627",
    ]),
    recoveryWorkflowSlug: "civil-unrest-support-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
  {
    emergencyType: "poisoning",
    jurisdictionCode: "KE",
    priority: 1,
    immediateActions: JSON.stringify([
      "Call 999 or Poison Control: +254 20 272 6300 (KNH)",
      "Do NOT induce vomiting unless instructed by medical personnel",
      "If chemical contact: flush skin/eyes with water for 15 minutes",
      "Bring the container or substance to the hospital",
      "Note time of ingestion and amount",
    ]),
    primaryContacts: JSON.stringify([
      { name: "National Emergency Line", number: "999", type: "emergency" },
      { name: "KNH Poison Control", number: "+254 20 272 6300", type: "medical" },
      { name: "Kenya Red Cross", number: "0800 720 999", type: "ambulance" },
    ]),
    nearestFacilityType: "hospital",
    alternativeFacilityType: "hospital",
    escalationPath: JSON.stringify([
      "Call 999 or KNH Poison Control immediately",
      "Transport to nearest hospital with the substance container",
      "Provide full history to medical staff",
    ]),
    safetyProtocol: JSON.stringify([
      "Do not give milk, water, or food unless instructed",
      "Keep the person awake and monitored",
      "If unconscious, place in recovery position",
    ]),
    evidenceGuidance: JSON.stringify([
      "Preserve the container or substance",
      "Note brand name, ingredients, and quantity consumed",
      "Record time of ingestion",
    ]),
    recoveryWorkflowSlug: "poisoning-treatment-kenya",
    caseTrackingEnabled: 1,
    offlineAvailable: 1,
    isActive: 1,
  },
];

console.log(`Seeding ${rules.length} emergency rules...`);
let inserted = 0;
let skipped = 0;

for (const rule of rules) {
  const [existing] = await db.execute(
    "SELECT id FROM udre_emergency_rules WHERE emergencyType = ? AND jurisdictionCode = ?",
    [rule.emergencyType, rule.jurisdictionCode]
  );
  if (existing.length > 0) {
    console.log(`  SKIP  ${rule.emergencyType} (already exists)`);
    skipped++;
    continue;
  }
  await db.execute(
    `INSERT INTO udre_emergency_rules
      (emergencyType, jurisdictionCode, priority, immediateActions, primaryContacts,
       nearestFacilityType, alternativeFacilityType, escalationPath, safetyProtocol,
       evidenceGuidance, recoveryWorkflowSlug, caseTrackingEnabled, offlineAvailable, isActive)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      rule.emergencyType, rule.jurisdictionCode, rule.priority,
      rule.immediateActions, rule.primaryContacts,
      rule.nearestFacilityType ?? null, rule.alternativeFacilityType ?? null,
      rule.escalationPath ?? null, rule.safetyProtocol ?? null,
      rule.evidenceGuidance ?? null, rule.recoveryWorkflowSlug ?? null,
      rule.caseTrackingEnabled, rule.offlineAvailable, rule.isActive,
    ]
  );
  console.log(`  OK    ${rule.emergencyType}`);
  inserted++;
}

await db.end();
console.log(`\nDone. ${inserted} inserted, ${skipped} skipped.`);
