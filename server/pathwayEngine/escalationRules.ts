// Emergency Architecture, phase 4: connects escalation (migration 0042's
// escalations table) to the scenario-specific critical questions the
// playbooks (migrations 0055/0085/0086/0087/0088) already ask -- these
// were two parallel, unconnected systems before this.
//
// Deliberately advisory only. escalateDimension (server/routers/emergency.ts)
// stays a human-triggered mutation, unchanged -- nothing here auto-creates
// an escalation, auto-notifies an organization, or auto-acts in any way.
// A rule match here is a signal a human reviews (citizen or responder),
// never a fact the system asserts on its own ("signals create
// intelligence, not facts", this codebase's own recurring principle,
// most visibly at OpsStatisticalReliability and the trust-profile
// dimensions in getOrganizationTrustProfile).
//
// Each rule names a real critical question this codebase already asks
// (not a new field invented for escalation) and the specific answer value
// that makes escalation genuinely worth a human's attention -- matching
// the same "only ask/flag what changes safety, dispatch, treatment,
// escalation, or legal protection" standard the playbooks themselves were
// built against.
export type EscalationTrigger =
  | "severity_increase"
  | "responder_unavailable"
  | "capability_insufficient"
  | "response_timeout"
  | "jurisdiction_change"
  | "manual";

export interface EscalationTriggerRule {
  questionKey: string;
  matchValue: string;
  trigger: EscalationTrigger;
  reason: string;
}

export const ESCALATION_TRIGGER_RULES: readonly EscalationTriggerRule[] = [
  // Fire (0085)
  { questionKey: "fire_anyone_trapped", matchValue: "true", trigger: "severity_increase", reason: "A person is reported trapped inside a fire." },
  // Flood (0085)
  { questionKey: "flood_anyone_trapped", matchValue: "true", trigger: "severity_increase", reason: "A person is reported trapped by rising water." },
  // Gas leak (0085)
  { questionKey: "gas_leak_active", matchValue: "true", trigger: "severity_increase", reason: "An active gas leak is reported." },
  // Building collapse (0085)
  { questionKey: "collapse_people_trapped", matchValue: "true", trigger: "severity_increase", reason: "People are reported trapped in a collapsed structure." },
  { questionKey: "collapse_structure_unstable", matchValue: "true", trigger: "severity_increase", reason: "The collapsed structure is reported still unstable." },
  // Robbery (0085)
  { questionKey: "crime_offender_present", matchValue: "true", trigger: "severity_increase", reason: "The offender is reported still present or nearby." },
  // Drowning (0085)
  { questionKey: "drowning_breathing_status", matchValue: "Not breathing", trigger: "severity_increase", reason: "The person is reported not breathing." },

  // Domestic violence / sexual assault / femicide (0086)
  { questionKey: "dv_abuser_has_access_now", matchValue: "true", trigger: "severity_increase", reason: "The person who caused harm is reported able to reach the survivor right now." },
  { questionKey: "sa_abuser_has_access_now", matchValue: "true", trigger: "severity_increase", reason: "The person who did this is reported able to reach the survivor right now." },
  { questionKey: "fem_others_in_danger", matchValue: "true", trigger: "severity_increase", reason: "Other people, including possibly children, are reported in immediate danger." },
  { questionKey: "fem_victim_status", matchValue: "No, deceased", trigger: "severity_increase", reason: "The person is reported deceased." },
  // Suicide / self-harm (0086) -- plan + means together is the standard
  // highest-risk crisis-triage signal, but either alone already changes
  // whether a human should act now, not just a good idea to log.
  { questionKey: "suicide_has_plan", matchValue: "true", trigger: "severity_increase", reason: "The person is reported to have a specific plan to end their life." },
  { questionKey: "suicide_has_means_access", matchValue: "true", trigger: "severity_increase", reason: "The person is reported to have access to the means of self-harm right now." },
  { questionKey: "suicide_already_harmed", matchValue: "true", trigger: "severity_increase", reason: "The person is reported to have already harmed themselves." },
  { questionKey: "mhc_risk_to_self_or_others", matchValue: "true", trigger: "severity_increase", reason: "The person is reported at risk of harming themselves or someone else right now." },
  // Child abuse / FGM / child labour (0086)
  { questionKey: "childabuse_with_alleged_abuser", matchValue: "true", trigger: "severity_increase", reason: "The child is reported still with the person who may have harmed them." },
  { questionKey: "childlabour_immediate_danger", matchValue: "true", trigger: "severity_increase", reason: "The child is reported in immediate physical danger." },

  // Cardiac arrest / stroke / road traffic / earthquake / explosion /
  // landslide (0087)
  { questionKey: "cardiac_is_breathing", matchValue: "false", trigger: "severity_increase", reason: "The person is reported not breathing normally." },
  { questionKey: "collapse_breathing_status", matchValue: "Not breathing", trigger: "severity_increase", reason: "The person is reported not breathing." },
  { questionKey: "rta_anyone_trapped", matchValue: "true", trigger: "severity_increase", reason: "A person is reported trapped in a vehicle." },
  { questionKey: "rta_fuel_leak_or_fire", matchValue: "true", trigger: "severity_increase", reason: "A fuel leak or fire risk is reported at a road traffic accident." },
  { questionKey: "eq_anyone_trapped", matchValue: "true", trigger: "severity_increase", reason: "A person is reported trapped after an earthquake." },
  { questionKey: "explosion_anyone_trapped", matchValue: "true", trigger: "severity_increase", reason: "A person is reported trapped after an explosion." },
  { questionKey: "explosion_further_risk", matchValue: "true", trigger: "severity_increase", reason: "A risk of further explosion is reported." },
  { questionKey: "landslide_anyone_trapped", matchValue: "true", trigger: "severity_increase", reason: "A person is reported trapped after a landslide." },
  { questionKey: "landslide_still_moving", matchValue: "true", trigger: "severity_increase", reason: "The ground or debris is reported still moving." },

  // Abduction / enforced disappearance / extrajudicial killing / torture
  // (0088)
  { questionKey: "abduction_still_captive", matchValue: "true", trigger: "severity_increase", reason: "The person is reported still being held." },
  { questionKey: "eok_others_at_risk", matchValue: "true", trigger: "severity_increase", reason: "Other people are reported in immediate danger." },
  { questionKey: "assault_offender_present", matchValue: "true", trigger: "severity_increase", reason: "The person who assaulted or threatened the survivor is reported still present or nearby." },
  { questionKey: "torture_ongoing", matchValue: "Happening right now", trigger: "severity_increase", reason: "This is reported as happening right now." },
] as const;
