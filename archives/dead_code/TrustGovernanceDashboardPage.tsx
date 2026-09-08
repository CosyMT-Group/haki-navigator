/**
 * Haki Navigator — Trust Governance Dashboard Page
 * Feature Implementation 08 (FI-08)
 *
 * Route: /admin/trust-governance
 *
 * Platform-wide governance view. Accessible to governance officers and administrators.
 * Wraps the TrustGovernanceDashboard component with the standard page shell.
 */

import React from "react";
import { TrustGovernanceDashboard } from "../components/TrustGovernanceDashboard";

export function TrustGovernanceDashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1">
          <a href="/" className="hover:text-blue-600 transition-colors">Home</a>
          <span>/</span>
          <a href="/admin" className="hover:text-blue-600 transition-colors">Admin</a>
          <span>/</span>
          <span className="text-gray-600">Trust Governance</span>
        </nav>

        <TrustGovernanceDashboard jurisdictionCode="KE" />
      </div>
    </div>
  );
}

export default TrustGovernanceDashboardPage;
