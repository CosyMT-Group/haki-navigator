export interface Business360Score {
  overallScore: number | null; // 0-100, null = no dimension has real data yet
  // Mirrors the assessmentStatus convention already established in
  // ops.ts's getTrustProfileForOrganization -- "no evidence yet" must never
  // be presented the same way as "a real, measured low score."
  assessmentStatus: "assessed" | "limited_evidence" | "not_yet_assessed";
  trustScore: number | null; // 0-100 (20%)
  customerRelationsScore: number | null; // 0-100 (20%)
  serviceDeliveryScore: number | null; // 0-100 (20%)
  reliabilityScore: number | null; // 0-100 (15%)
  productQualityScore: number | null; // 0-100 (15%)
  responseScore: number | null; // 0-100 (10%)

  trustLabel: string;
  trustBadgeColor: string;
  explanation: string;
  totalInteractions: number;

  breakdown: {
    category: string;
    key: "trustScore" | "customerRelationsScore" | "serviceDeliveryScore" | "reliabilityScore" | "productQualityScore" | "responseScore";
    score: number | null;
    hasData: boolean;
    weight: number;
    description: string;
    factors: string[];
  }[];

  insights: {
    type: "positive" | "negative" | "info";
    title: string;
    description: string;
    category: string;
  }[];

  antiManipulationAudit: {
    verifiedRatio: number;
    // No automated manipulation-detection pass exists yet — this field is
    // only ever set when a real check has actually run. Omitted (not
    // defaulted to false) rather than falsely implying a check occurred.
    isSuspiciousPattern?: boolean;
    auditStatus: string;
    confidenceScore: number;
  };
}

const DIMENSION_WEIGHTS = {
  trustScore: 20,
  customerRelationsScore: 20,
  serviceDeliveryScore: 20,
  reliabilityScore: 15,
  productQualityScore: 15,
  responseScore: 10,
} as const;

/**
 * Computes an organization's intelligence score from ONLY real, stored
 * signals. Fixed 2026-10-04: every dimension here used to start from an
 * arbitrary baseline (40/75/70/75/80/70 points) before any real evidence was
 * added, so a profile with zero reviews, zero inquiries, and zero verified
 * credentials still produced a confident-looking 70-91% score — the exact
 * "fabricated/padded stat" anti-pattern this codebase has already fixed five
 * other times (FRONTEND_BACKEND_CONNECTION_MATRIX.md). A dimension with no
 * real signal now returns null and is excluded from the weighted blend
 * (remaining weights renormalize) rather than padded with a guess. An org
 * with no real signal anywhere returns overallScore: null, matching the
 * "not_yet_assessed" honesty convention already used by the Trust tab.
 */
export function calculateBusinessIntelligenceScore(
  profile: any,
  feedbackList: any[] = [],
  inquiriesList: any[] = [],
  responsesList: any[] = []
): Business360Score {
  // 1. Trust Score (20% weight) — built only from real, on-file facts:
  // verification status, claim status, registered credentials, website.
  // "unverified" is itself real information (we asked, we know the answer),
  // so this dimension always has data; there is no arbitrary floor anymore.
  let trustPoints = 0;
  if (profile.verificationStatus === "verified") trustPoints += 50;
  else if (profile.verificationStatus === "pending") trustPoints += 20;

  if (profile.claimStatus === "verified" || profile.claimStatus === "claimed") trustPoints += 15;

  const licenses = Array.isArray(profile.licenses) ? profile.licenses : [];
  const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
  const accreds = Array.isArray(profile.accreditations) ? profile.accreditations : [];
  const members = Array.isArray(profile.memberships) ? profile.memberships : [];
  const brandsCount = Array.isArray(profile.brandsCarried) ? profile.brandsCarried.length : 0;

  const credentialsCount = licenses.length + certs.length + accreds.length + members.length;
  trustPoints += Math.min(20, credentialsCount * 4);

  if (profile.officialWebsiteVerification || profile.websiteUrl) trustPoints += 15;

  // A totally untouched profile (no verification attempted, no claim, no
  // credentials, no website) has earned zero positive signal — that's the
  // same "nothing recorded yet" state as every other dimension, not a real
  // measured 0%, so it's excluded from the blend rather than dragging the
  // overall score to zero.
  const trustScore: number | null = trustPoints > 0 ? Math.min(100, trustPoints) : null;

  // 2. Customer Relations (20% weight) — only computed when a real review
  // or a real CSAT metric exists. No default when neither exists.
  let customerRelationsScore: number | null = null;
  let feedbackResponseRatio: number | null = null;
  if (feedbackList.length > 0) {
    let feedbackSum = 0;
    feedbackList.forEach((fb) => {
      if (fb.experienceType === "positive") feedbackSum += 95;
      else if (fb.experienceType === "neutral" || fb.experienceType === "question") feedbackSum += 75;
      else if (fb.experienceType === "negative") feedbackSum += 35;
      else feedbackSum += ((fb.rating || 4) / 5) * 100;
    });
    let customerRelationsPoints = feedbackSum / feedbackList.length;
    if (responsesList.length > 0) {
      feedbackResponseRatio = Math.min(1, responsesList.length / feedbackList.length);
      customerRelationsPoints += feedbackResponseRatio * 10;
    }
    customerRelationsScore = Math.min(100, Math.round(customerRelationsPoints));
  } else if (profile.cxMetrics?.csatScore) {
    customerRelationsScore = Math.min(100, Math.round(Number(profile.cxMetrics.csatScore)));
  }

  // 3. Service Delivery (20% weight) — only computed when the profile lists
  // real offerings, a real resolution-rate metric, or real delivery options.
  const servicesCount = Array.isArray(profile.servicesOffered) ? profile.servicesOffered.length : 0;
  const productsCount = Array.isArray(profile.productsOffered) ? profile.productsOffered.length : 0;
  const offeringsTotal = servicesCount + productsCount;
  const hasDeliveryOptions = Array.isArray(profile.deliveryOptions) && profile.deliveryOptions.length > 0;
  const hasResolutionRate = profile.cxMetrics?.issueResolutionRate != null && !isNaN(parseFloat(String(profile.cxMetrics.issueResolutionRate)));

  let serviceDeliveryScore: number | null = null;
  if (offeringsTotal > 0 || hasDeliveryOptions || hasResolutionRate) {
    let serviceDeliveryPoints = 0;
    if (offeringsTotal >= 5) serviceDeliveryPoints += 55;
    else if (offeringsTotal >= 2) serviceDeliveryPoints += 40;
    else if (offeringsTotal >= 1) serviceDeliveryPoints += 25;
    if (hasDeliveryOptions) serviceDeliveryPoints += 15;
    if (hasResolutionRate) {
      const rate = parseFloat(String(profile.cxMetrics.issueResolutionRate));
      serviceDeliveryPoints = offeringsTotal > 0 || hasDeliveryOptions ? (serviceDeliveryPoints + rate) / 2 : rate;
    }
    serviceDeliveryScore = Math.min(100, Math.round(serviceDeliveryPoints));
  }

  // 4. Product / Service Quality (15% weight) — only computed from a real
  // aggregated rating, real certifications, real specializations, or a real
  // listed brand portfolio.
  const hasSpecializations = Array.isArray(profile.specializations) && profile.specializations.length > 0;
  let productQualityScore: number | null = null;
  if (profile.rating) {
    productQualityScore = Math.round((profile.rating / 5) * 100);
  } else if (certs.length > 0 || hasSpecializations || brandsCount > 0) {
    let qualityPoints = 0;
    if (certs.length > 0) qualityPoints += 55;
    if (hasSpecializations) qualityPoints += 25;
    if (brandsCount > 0) qualityPoints += 20;
    productQualityScore = Math.min(100, qualityPoints);
  }

  // 5. Response & Engagement (10% weight) — only computed from real
  // inquiries or a real on-file average response time.
  let responseScore: number | null = null;
  if (inquiriesList.length > 0) {
    const readOrReplied = inquiriesList.filter((i) => i.status !== "unread").length;
    const inquiryRatio = readOrReplied / inquiriesList.length;
    responseScore = Math.round(60 + inquiryRatio * 40);
  } else if (profile.performanceMetrics?.avgResponseTime) {
    const timeStr = String(profile.performanceMetrics.avgResponseTime).toLowerCase();
    if (timeStr.includes("min") || timeStr.includes("1 hour") || timeStr.includes("< 2")) responseScore = 96;
    else if (timeStr.includes("24") || timeStr.includes("day")) responseScore = 78;
  }

  // 6. Reliability & Standing (15% weight) — only computed when a real
  // founding year or a real registration status is on file. Previously this
  // awarded +10 points for a MISSING founding year, which rewarded absence
  // of data the same as a 2-5 year old verified business.
  let reliabilityScore: number | null = null;
  const currentYear = new Date().getFullYear();
  if (profile.yearEstablished || profile.registrationStatus === "Registered" || profile.registrationStatus === "Active") {
    let reliabilityPoints = 0;
    if (profile.yearEstablished) {
      const age = currentYear - profile.yearEstablished;
      if (age >= 10) reliabilityPoints += 65;
      else if (age >= 5) reliabilityPoints += 50;
      else if (age >= 2) reliabilityPoints += 35;
      else reliabilityPoints += 20;
    }
    if (profile.registrationStatus === "Registered" || profile.registrationStatus === "Active") reliabilityPoints += 35;
    reliabilityScore = Math.min(100, reliabilityPoints);
  }

  // Weighted blend over only the dimensions that have real data —
  // renormalized so missing dimensions neither inflate nor drag the score.
  const dimensions: { key: keyof typeof DIMENSION_WEIGHTS; score: number | null }[] = [
    { key: "trustScore", score: trustScore },
    { key: "customerRelationsScore", score: customerRelationsScore },
    { key: "serviceDeliveryScore", score: serviceDeliveryScore },
    { key: "reliabilityScore", score: reliabilityScore },
    { key: "productQualityScore", score: productQualityScore },
    { key: "responseScore", score: responseScore },
  ];
  const available = dimensions.filter((d) => d.score != null) as { key: keyof typeof DIMENSION_WEIGHTS; score: number }[];
  const availableWeightSum = available.reduce((sum, d) => sum + DIMENSION_WEIGHTS[d.key], 0);
  const overallScore = availableWeightSum > 0
    ? Math.round(available.reduce((sum, d) => sum + d.score * (DIMENSION_WEIGHTS[d.key] / availableWeightSum), 0))
    : null;

  // Total recorded interactions — no padding. A business with zero real
  // interactions honestly reports zero, not a fabricated minimum.
  const reviewSignal = profile.reviewCount ?? feedbackList.length;
  const totalInteractions = reviewSignal + inquiriesList.length;

  const assessmentStatus: Business360Score["assessmentStatus"] =
    overallScore == null ? "not_yet_assessed" : totalInteractions > 0 ? "assessed" : "limited_evidence";

  // Trust label & color — only the "assessed" tier (backed by real customer
  // interactions) uses the confident, evidence-implying labels. Everything
  // else is framed honestly as what it actually is: a verification fact or
  // an unassessed listing, never a trust claim we haven't earned.
  let trustLabel: string;
  let trustBadgeColor: string;
  if (assessmentStatus === "not_yet_assessed") {
    trustLabel = "Not Yet Assessed";
    trustBadgeColor = "bg-slate-100 text-slate-800 border-slate-300";
  } else if (assessmentStatus === "limited_evidence") {
    if (profile.verificationStatus === "verified") {
      trustLabel = "Verified Organization";
      trustBadgeColor = "bg-blue-50 text-blue-800 border-blue-200";
    } else {
      trustLabel = "Profile Listed";
      trustBadgeColor = "bg-slate-100 text-slate-800 border-slate-300";
    }
  } else if (overallScore! >= 92) {
    trustLabel = "Highly Trusted Business";
    trustBadgeColor = "bg-emerald-100 text-emerald-900 border-emerald-300";
  } else if (overallScore! >= 82) {
    trustLabel = "Verified & Dependable";
    trustBadgeColor = "bg-blue-100 text-blue-900 border-blue-300";
  } else if (overallScore! >= 70) {
    trustLabel = "Established Service Provider";
    trustBadgeColor = "bg-amber-100 text-amber-900 border-amber-300";
  } else {
    trustLabel = "Growing Platform Business";
    trustBadgeColor = "bg-slate-100 text-slate-800 border-slate-300";
  }

  const explanation = totalInteractions > 0
    ? `Based on ${totalInteractions.toLocaleString()} recorded customer interaction${totalInteractions === 1 ? "" : "s"}, verified business credentials, and profile completeness.`
    : availableWeightSum > 0
      ? "Based on verified business credentials and profile completeness — no customer interactions recorded yet."
      : "No verified credentials, listed offerings, or customer interactions recorded yet.";

  const branchCount = Array.isArray(profile.branchLocations) ? profile.branchLocations.length : 0;
  const digitalChannelsCount = Array.isArray(profile.digitalChannels) ? profile.digitalChannels.length : 0;

  const breakdown: Business360Score["breakdown"] = [
    {
      category: "Customer Trust",
      key: "trustScore",
      score: trustScore,
      hasData: trustScore != null,
      weight: 20,
      description: "Verified statutory licenses, registered business entity status, and credential transparency.",
      factors: trustScore != null
        ? [
            profile.verificationStatus === "verified" ? "Officially Verified Entity" : profile.verificationStatus === "pending" ? "Verification Pending" : "Not Yet Verified",
            `${licenses.length} Registered Licenses`,
            `${certs.length} Quality Certifications`,
          ]
        : ["No verification, credentials, or claim on file yet"],
    },
    {
      category: "Customer Relations",
      key: "customerRelationsScore",
      score: customerRelationsScore,
      hasData: customerRelationsScore != null,
      weight: 20,
      description: "Customer interaction satisfaction, dispute resolution, and feedback sentiment balance.",
      factors: customerRelationsScore != null
        ? [
            `${reviewSignal} Recorded Customer Review${reviewSignal === 1 ? "" : "s"}`,
            ...(feedbackResponseRatio != null ? [`${Math.round(feedbackResponseRatio * 100)}% of Feedback Responded To`] : []),
          ]
        : ["No recorded customer feedback yet"],
    },
    {
      category: "Service Delivery",
      key: "serviceDeliveryScore",
      score: serviceDeliveryScore,
      hasData: serviceDeliveryScore != null,
      weight: 20,
      description: "Timely delivery execution, operational coverage, and service requirement clarity.",
      factors: serviceDeliveryScore != null
        ? [
            `${offeringsTotal} Active Products & Services`,
            ...(hasDeliveryOptions ? ["Delivery Options Listed"] : []),
          ]
        : ["No services or products listed yet"],
    },
    {
      category: "Reliability & Standing",
      key: "reliabilityScore",
      score: reliabilityScore,
      hasData: reliabilityScore != null,
      weight: 15,
      description: "Company history, active registration standing, and ongoing compliance continuity.",
      factors: reliabilityScore != null
        ? [
            profile.yearEstablished ? `Established ${profile.yearEstablished} (${currentYear - profile.yearEstablished} yrs)` : "Establishment Year Not On File",
            ...((profile.registrationStatus === "Registered" || profile.registrationStatus === "Active") ? ["Active Registration Standing"] : []),
            ...(branchCount > 0 ? [`${branchCount} Branch Location${branchCount === 1 ? "" : "s"} On File`] : []),
          ]
        : ["No founding year or registration status on file"],
    },
    {
      category: "Product & Service Quality",
      key: "productQualityScore",
      score: productQualityScore,
      hasData: productQualityScore != null,
      weight: 15,
      description: "Quality standardization, brand authenticity, and specialization standards.",
      factors: productQualityScore != null
        ? [
            certs.length > 0 ? `${certs.length} Quality Certification${certs.length === 1 ? "" : "s"} On File` : "No Certifications On File",
            ...(brandsCount > 0 ? [`${brandsCount} Brand${brandsCount === 1 ? "" : "s"} Carried`] : []),
            ...(hasSpecializations ? ["Specializations Listed"] : []),
          ]
        : ["No certifications, specializations, brands, or rating on file"],
    },
    {
      category: "Response & Engagement",
      key: "responseScore",
      score: responseScore,
      hasData: responseScore != null,
      weight: 10,
      description: "Customer inquiry response speed, digital availability, and communication frequency.",
      factors: responseScore != null
        ? [
            ...(profile.performanceMetrics?.avgResponseTime ? [String(profile.performanceMetrics.avgResponseTime)] : []),
            ...(digitalChannelsCount > 0 ? [`${digitalChannelsCount} Digital Channel${digitalChannelsCount === 1 ? "" : "s"} Listed`] : []),
            ...(inquiriesList.length > 0 ? [`${inquiriesList.length} Recorded Inquir${inquiriesList.length === 1 ? "y" : "ies"}`] : []),
          ]
        : ["No recorded inquiries or response-time data yet"],
    },
  ];

  // Business Owner Dashboard Insights — each is conditional on a real signal,
  // never asserted unconditionally regardless of the business's actual data.
  const insights: Business360Score["insights"] = [];
  if (trustScore != null && trustScore >= 70) {
    insights.push({
      type: "positive",
      title: "Strong Customer Trust & Credentials",
      description: "Your verification status and registered credentials are contributing positively to your Trust score.",
      category: "Trust & Verification",
    });
  } else {
    insights.push({
      type: "info",
      title: "Build Your Trust Score",
      description: "Completing business verification and uploading licenses or certifications will raise your Trust score.",
      category: "Trust & Verification",
    });
  }
  if (responseScore != null) {
    insights.push({
      type: responseScore < 70 ? "negative" : "positive",
      title: responseScore < 70 ? "Response Performance Needs Attention" : "Strong Response Performance",
      description:
        responseScore < 70
          ? "Replying to customer inquiries promptly will raise your Response score."
          : "Your current inquiry response pattern is maintaining a healthy Response score.",
      category: "Communication",
    });
  } else {
    insights.push({
      type: "info",
      title: "No Response Data Yet",
      description: "Respond to a customer inquiry to start building a Response & Engagement score.",
      category: "Communication",
    });
  }
  insights.push({
    type: "info",
    title: "Service Delivery SLA Impact",
    description: offeringsTotal > 0
      ? `Adding structured requirements and turnaround times for your ${offeringsTotal} offerings will further boost your Service Delivery score.`
      : "Listing your products and services is the first step toward a Service Delivery score.",
    category: "Service Delivery",
  });

  // Data-confidence indicator, honestly derived from real sample size — NOT
  // an anti-manipulation/fraud check (no such detection exists in this
  // codebase). isSuspiciousPattern is intentionally omitted rather than
  // defaulted to false, since no check to justify that claim has run.
  const positiveFeedbackCount = feedbackList.filter((fb: any) => fb.experienceType === "positive").length;
  const antiManipulationAudit: Business360Score["antiManipulationAudit"] = {
    verifiedRatio: feedbackList.length > 0 ? Number((positiveFeedbackCount / feedbackList.length).toFixed(2)) : 0,
    auditStatus: totalInteractions > 0
      ? `Score derived from ${totalInteractions.toLocaleString()} recorded interaction${totalInteractions === 1 ? "" : "s"}.`
      : "No recorded interactions yet — score reflects verification and profile completeness only.",
    confidenceScore: totalInteractions >= 200 ? 90 : totalInteractions >= 50 ? 75 : totalInteractions >= 10 ? 55 : totalInteractions > 0 ? 35 : 15,
  };

  return {
    overallScore,
    assessmentStatus,
    trustScore,
    customerRelationsScore,
    serviceDeliveryScore,
    reliabilityScore,
    productQualityScore,
    responseScore,
    trustLabel,
    trustBadgeColor,
    explanation,
    totalInteractions,
    breakdown,
    insights,
    antiManipulationAudit,
  };
}
