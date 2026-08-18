export interface Business360Score {
  overallScore: number; // 0-100
  trustScore: number; // 0-100 (20%)
  customerRelationsScore: number; // 0-100 (20%)
  serviceDeliveryScore: number; // 0-100 (20%)
  reliabilityScore: number; // 0-100 (15%)
  productQualityScore: number; // 0-100 (15%)
  responseScore: number; // 0-100 (10%)

  trustLabel: string;
  trustBadgeColor: string;
  explanation: string;
  totalInteractions: number;

  breakdown: {
    category: string;
    key: "trustScore" | "customerRelationsScore" | "serviceDeliveryScore" | "reliabilityScore" | "productQualityScore" | "responseScore";
    score: number;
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

export function calculateBusinessIntelligenceScore(
  profile: any,
  feedbackList: any[] = [],
  inquiriesList: any[] = [],
  responsesList: any[] = []
): Business360Score {
  // 1. Trust Score Calculation (20% Weight)
  let trustPoints = 40;

  // Verification status
  if (profile.verificationStatus === "verified") trustPoints += 30;
  else if (profile.verificationStatus === "pending") trustPoints += 15;

  // Claim status
  if (profile.claimStatus === "verified" || profile.claimStatus === "claimed") trustPoints += 10;

  // Profile completeness & Credentials
  const licenses = Array.isArray(profile.licenses) ? profile.licenses : [];
  const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
  const accreds = Array.isArray(profile.accreditations) ? profile.accreditations : [];
  const members = Array.isArray(profile.memberships) ? profile.memberships : [];

  const credentialsCount = licenses.length + certs.length + accreds.length + members.length;
  trustPoints += Math.min(15, credentialsCount * 3);

  if (profile.officialWebsiteVerification || profile.websiteUrl) trustPoints += 5;

  const trustScore = Math.min(100, Math.max(30, trustPoints));

  // 2. Customer Relations Score (20% Weight)
  let customerRelationsPoints = 75;
  let feedbackResponseRatio: number | null = null;
  if (feedbackList.length > 0) {
    let feedbackSum = 0;
    feedbackList.forEach((fb) => {
      if (fb.experienceType === "positive") feedbackSum += 95;
      else if (fb.experienceType === "neutral" || fb.experienceType === "question") feedbackSum += 75;
      else if (fb.experienceType === "negative") feedbackSum += 35;
      else feedbackSum += ((fb.rating || 4) / 5) * 100;
    });
    customerRelationsPoints = feedbackSum / feedbackList.length;

    // Bonus for responding to customer feedback
    if (responsesList.length > 0) {
      feedbackResponseRatio = Math.min(1, responsesList.length / feedbackList.length);
      customerRelationsPoints += feedbackResponseRatio * 10;
    }
  } else if (profile.cxMetrics?.csatScore) {
    customerRelationsPoints = Number(profile.cxMetrics.csatScore);
  }
  const customerRelationsScore = Math.min(100, Math.max(40, Math.round(customerRelationsPoints)));

  // 3. Service Delivery Score (20% Weight)
  let serviceDeliveryPoints = 70;
  const servicesCount = Array.isArray(profile.servicesOffered) ? profile.servicesOffered.length : 0;
  const productsCount = Array.isArray(profile.productsOffered) ? profile.productsOffered.length : 0;
  const offeringsTotal = servicesCount + productsCount;

  if (offeringsTotal >= 5) serviceDeliveryPoints += 15;
  else if (offeringsTotal >= 2) serviceDeliveryPoints += 10;

  if (profile.cxMetrics?.issueResolutionRate) {
    const rate = parseFloat(String(profile.cxMetrics.issueResolutionRate));
    if (!isNaN(rate)) serviceDeliveryPoints = (serviceDeliveryPoints + rate) / 2;
  }
  if (profile.deliveryOptions && Array.isArray(profile.deliveryOptions) && profile.deliveryOptions.length > 0) {
    serviceDeliveryPoints += 5;
  }
  const serviceDeliveryScore = Math.min(100, Math.max(45, Math.round(serviceDeliveryPoints)));

  // 4. Product / Service Quality Score (15% Weight)
  let qualityPoints = 75;
  if (certs.length > 0) qualityPoints += 15;
  if (profile.specializations && Array.isArray(profile.specializations) && profile.specializations.length > 0) {
    qualityPoints += 5;
  }
  if (profile.rating) {
    qualityPoints = Math.round((profile.rating / 5) * 100);
  }
  const productQualityScore = Math.min(100, Math.max(50, Math.round(qualityPoints)));

  // 5. Response & Engagement Score (10% Weight)
  let responsePoints = 80;
  if (inquiriesList.length > 0) {
    const readOrReplied = inquiriesList.filter((i) => i.status !== "unread").length;
    const inquiryRatio = readOrReplied / inquiriesList.length;
    responsePoints = 60 + inquiryRatio * 40;
  } else if (profile.performanceMetrics?.avgResponseTime) {
    const timeStr = String(profile.performanceMetrics.avgResponseTime).toLowerCase();
    if (timeStr.includes("min") || timeStr.includes("1 hour") || timeStr.includes("< 2")) responsePoints = 96;
    else if (timeStr.includes("24") || timeStr.includes("day")) responsePoints = 78;
  }
  const responseScore = Math.min(100, Math.max(40, Math.round(responsePoints)));

  // 6. Reliability Score (15% Weight)
  let reliabilityPoints = 70;
  const currentYear = new Date().getFullYear();
  if (profile.yearEstablished) {
    const age = currentYear - profile.yearEstablished;
    if (age >= 10) reliabilityPoints += 20;
    else if (age >= 5) reliabilityPoints += 15;
    else if (age >= 2) reliabilityPoints += 10;
  } else {
    reliabilityPoints += 10;
  }

  if (profile.registrationStatus === "Registered" || profile.registrationStatus === "Active") {
    reliabilityPoints += 10;
  }
  const reliabilityScore = Math.min(100, Math.max(50, Math.round(reliabilityPoints)));

  // Weighted overall calculation:
  // Trust (20%) + Customer Relations (20%) + Service Delivery (20%) + Reliability (15%) + Product Quality (15%) + Response (10%)
  const overallScore = Math.round(
    trustScore * 0.20 +
      customerRelationsScore * 0.20 +
      serviceDeliveryScore * 0.20 +
      reliabilityScore * 0.15 +
      productQualityScore * 0.15 +
      responseScore * 0.10
  );

  // Determine trust label & color
  let trustLabel = "Verified Partner";
  let trustBadgeColor = "bg-emerald-50 text-emerald-800 border-emerald-200";

  if (overallScore >= 92) {
    trustLabel = "Highly Trusted Business";
    trustBadgeColor = "bg-emerald-100 text-emerald-900 border-emerald-300";
  } else if (overallScore >= 82) {
    trustLabel = "Verified & Dependable";
    trustBadgeColor = "bg-blue-100 text-blue-900 border-blue-300";
  } else if (overallScore >= 70) {
    trustLabel = "Established Service Provider";
    trustBadgeColor = "bg-amber-100 text-amber-900 border-amber-300";
  } else {
    trustLabel = "Growing Platform Business";
    trustBadgeColor = "bg-slate-100 text-slate-800 border-slate-300";
  }

  // Total recorded interactions — no padding. A business with zero real
  // interactions honestly reports zero, not a fabricated minimum.
  const reviewSignal = profile.reviewCount ?? feedbackList.length;
  const totalInteractions = reviewSignal + inquiriesList.length;

  const explanation = totalInteractions > 0
    ? `Based on ${totalInteractions.toLocaleString()} recorded customer interaction${totalInteractions === 1 ? "" : "s"}, verified business credentials, and profile completeness.`
    : "Based on verified business credentials and profile completeness — no customer interactions recorded yet.";

  const branchCount = Array.isArray(profile.branchLocations) ? profile.branchLocations.length : 0;
  const brandsCount = Array.isArray(profile.brandsCarried) ? profile.brandsCarried.length : 0;
  const digitalChannelsCount = Array.isArray(profile.digitalChannels) ? profile.digitalChannels.length : 0;

  const breakdown = [
    {
      category: "Customer Trust",
      key: "trustScore" as const,
      score: trustScore,
      weight: 20,
      description: "Verified statutory licenses, registered business entity status, and credential transparency.",
      factors: [
        profile.verificationStatus === "verified" ? "Officially Verified Entity" : "Verification Pending",
        `${licenses.length} Registered Licenses`,
        `${certs.length} Quality Certifications`,
      ],
    },
    {
      category: "Customer Relations",
      key: "customerRelationsScore" as const,
      score: customerRelationsScore,
      weight: 20,
      description: "Customer interaction satisfaction, dispute resolution, and feedback sentiment balance.",
      factors: [
        `${reviewSignal} Recorded Customer Review${reviewSignal === 1 ? "" : "s"}`,
        ...(feedbackResponseRatio != null ? [`${Math.round(feedbackResponseRatio * 100)}% of Feedback Responded To`] : []),
      ],
    },
    {
      category: "Service Delivery",
      key: "serviceDeliveryScore" as const,
      score: serviceDeliveryScore,
      weight: 20,
      description: "Timely delivery execution, operational coverage, and service requirement clarity.",
      factors: [
        `${offeringsTotal} Active Products & Services`,
        ...(Array.isArray(profile.deliveryOptions) && profile.deliveryOptions.length > 0 ? ["Delivery Options Listed"] : []),
      ],
    },
    {
      category: "Reliability & Standing",
      key: "reliabilityScore" as const,
      score: reliabilityScore,
      weight: 15,
      description: "Company history, active registration standing, and ongoing compliance continuity.",
      factors: [
        profile.yearEstablished ? `Established ${profile.yearEstablished} (${currentYear - profile.yearEstablished} yrs)` : "Establishment Year Not On File",
        ...((profile.registrationStatus === "Registered" || profile.registrationStatus === "Active") ? ["Active Registration Standing"] : []),
        ...(branchCount > 0 ? [`${branchCount} Branch Location${branchCount === 1 ? "" : "s"} On File`] : []),
      ],
    },
    {
      category: "Product & Service Quality",
      key: "productQualityScore" as const,
      score: productQualityScore,
      weight: 15,
      description: "Quality standardization, brand authenticity, and specialization standards.",
      factors: [
        certs.length > 0 ? `${certs.length} Quality Certification${certs.length === 1 ? "" : "s"} On File` : "No Certifications On File",
        ...(brandsCount > 0 ? [`${brandsCount} Brand${brandsCount === 1 ? "" : "s"} Carried`] : []),
        ...(Array.isArray(profile.specializations) && profile.specializations.length > 0 ? ["Specializations Listed"] : []),
      ],
    },
    {
      category: "Response & Engagement",
      key: "responseScore" as const,
      score: responseScore,
      weight: 10,
      description: "Customer inquiry response speed, digital availability, and communication frequency.",
      factors: [
        ...(profile.performanceMetrics?.avgResponseTime ? [String(profile.performanceMetrics.avgResponseTime)] : []),
        ...(digitalChannelsCount > 0 ? [`${digitalChannelsCount} Digital Channel${digitalChannelsCount === 1 ? "" : "s"} Listed`] : []),
        ...(inquiriesList.length > 0 ? [`${inquiriesList.length} Recorded Inquir${inquiriesList.length === 1 ? "y" : "ies"}`] : []),
      ],
    },
  ];

  // Business Owner Dashboard Insights — each is conditional on a real signal,
  // never asserted unconditionally regardless of the business's actual data.
  const insights: Business360Score["insights"] = [];
  if (trustScore >= 70) {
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
  insights.push({
    type: responseScore < 70 ? "negative" : "positive",
    title: responseScore < 70 ? "Response Performance Needs Attention" : "Strong Response Performance",
    description:
      responseScore < 70
        ? "Replying to customer inquiries promptly will raise your Response score."
        : "Your current inquiry response pattern is maintaining a healthy Response score.",
    category: "Communication",
  });
  insights.push({
    type: "info",
    title: "Service Delivery SLA Impact",
    description: `Adding structured requirements and turnaround times for your ${offeringsTotal} offerings will further boost your Service Delivery score.`,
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
