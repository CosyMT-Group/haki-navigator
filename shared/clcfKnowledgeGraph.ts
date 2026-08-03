/**
 * Haki Navigator — National Knowledge Graph Specification
 * 
 * Version: 1.0 (Sprint 4)
 * Governed By:
 * - Frozen DAC v1.0 & Database Evolution Constitution
 * - Frozen PIC v1.0 & Platform Impact Rule (PIR)
 */

export type GraphNodeType =
  | "Citizen"
  | "LifeStage"
  | "LifeEvent"
  | "Document"
  | "Institution"
  | "Law"
  | "Service"
  | "UdreRule";

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  slug?: string;
  data?: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relationship:
    | "IN_STAGE"
    | "PREREQUISITE_OF"
    | "REQUIRES_DOCUMENT"
    | "GOVERNED_BY"
    | "ISSUED_BY"
    | "EVALUATED_BY"
    | "TRIGGERS_NEXT_STAGE";
  weight?: number;
}

export interface KnowledgeGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface PrerequisiteChainResult {
  targetEventId: string;
  targetEventTitle: string;
  missingPrerequisites: {
    eventId: string;
    title: string;
    requiredDocumentTitle?: string;
  }[];
  isFullyEligible: boolean;
  orderedPath: string[];
}

/**
 * Builds the National Knowledge Graph from the Life Event Catalogue and CKM mappings
 */
export function buildNationalKnowledgeGraph(): KnowledgeGraphData {
  const nodes: GraphNode[] = [
    { id: "node-citizen", type: "Citizen", label: "Kenyan Citizen Lifecycle" },
  ];
  const edges: GraphEdge[] = [];

  // Core Institutions
  const coreInstitutions = [
    { id: "inst-crs", label: "Civil Registration Services (CRS)", slug: "crs" },
    { id: "inst-nrb", label: "National Registration Bureau (NRB)", slug: "nrb" },
    { id: "inst-kra", label: "Kenya Revenue Authority (KRA)", slug: "kra" },
    { id: "inst-sha", label: "Social Health Authority (SHA)", slug: "sha" },
    { id: "inst-dci", label: "Directorate of Criminal Investigations (DCI)", slug: "dci" },
    { id: "inst-brs", label: "Business Registration Service (BRS)", slug: "brs" },
    { id: "inst-lands", label: "Ministry of Lands (Ardhisasa)", slug: "lands" },
    { id: "inst-immigration", label: "Directorate of Immigration Services", slug: "immigration" },
    { id: "inst-judiciary", label: "Judiciary of Kenya / High Court", slug: "judiciary" },
    { id: "inst-nssf", label: "National Social Security Fund (NSSF)", slug: "nssf" },
  ];

  for (const inst of coreInstitutions) {
    nodes.push({
      id: inst.id,
      type: "Institution",
      label: inst.label,
      slug: inst.slug,
    });
  }

  // Sample Documents
  const coreDocuments = [
    { id: "doc-birth-cert", label: "Birth Certificate" },
    { id: "doc-national-id", label: "National Identity Card (Maisha Namba)" },
    { id: "doc-kra-pin", label: "KRA Tax PIN Certificate" },
    { id: "doc-sha-card", label: "SHA Health Registration" },
    { id: "doc-good-conduct", label: "Police Clearance Certificate" },
    { id: "doc-title-deed", label: "Official Land Title Deed" },
  ];

  for (const doc of coreDocuments) {
    nodes.push({
      id: doc.id,
      type: "Document",
      label: doc.label,
    });
  }

  // Connect Prerequisite Chains & Event Edges
  edges.push(
    { id: "e1", sourceId: "doc-birth-cert", targetId: "doc-national-id", relationship: "PREREQUISITE_OF" },
    { id: "e2", sourceId: "doc-national-id", targetId: "doc-kra-pin", relationship: "PREREQUISITE_OF" },
    { id: "e3", sourceId: "doc-national-id", targetId: "doc-sha-card", relationship: "PREREQUISITE_OF" },
    { id: "e4", sourceId: "inst-crs", targetId: "doc-birth-cert", relationship: "ISSUED_BY" },
    { id: "e5", sourceId: "inst-nrb", targetId: "doc-national-id", relationship: "ISSUED_BY" },
    { id: "e6", sourceId: "inst-kra", targetId: "doc-kra-pin", relationship: "ISSUED_BY" }
  );

  return { nodes, edges };
}
