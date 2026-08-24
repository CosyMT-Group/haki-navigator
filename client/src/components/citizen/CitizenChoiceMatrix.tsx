/**
 * CitizenChoiceMatrix.tsx — Pillar C: Decision Support Intelligence
 * Side-by-side multi-attribute comparison matrix across organizations
 * (hospitals, universities, banks, law firms, county offices).
 */
import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Star,
  Zap,
  ArrowRight,
  Filter,
} from "lucide-react";
import { trpc } from "../../lib/trpc";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

interface CitizenChoiceMatrixProps {
  category?: string; // 'HOSPITAL' | 'UNIVERSITY' | 'BANK' | 'LAW_FIRM' | 'COUNTY_OFFICE'
  userCriteria?: string;
  onSelectEntity?: (entity: any) => void;
}

export const CitizenChoiceMatrix: React.FC<CitizenChoiceMatrixProps> = ({
  category = "HOSPITAL",
  userCriteria,
  onSelectEntity,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(category);
  const { data: entities = [], isLoading } = trpc.citizen.getEntityRankings.useQuery({
    category: selectedCategory,
    criteria: userCriteria,
  });

  const categories = [
    { key: "HOSPITAL", label: "Healthcare & Hospitals (SHA)" },
    { key: "UNIVERSITY", label: "Universities (KUCCPS)" },
    { key: "BANK", label: "Banks & Revenue (eCitizen)" },
    { key: "COUNTY_OFFICE", label: "County Service Hubs" },
  ];

  return (
    <div className="bg-white border rounded-xl p-5 shadow-sm space-y-4 my-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-gray-900 text-lg">Citizen Decision Support Matrix</h3>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Compare verified institutions by speed, trust rating, processing time, and accreditation.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c.key}
              onClick={() => setSelectedCategory(c.key)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                selectedCategory === c.key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-lg"></div>
          ))}
        </div>
      ) : entities.length === 0 ? (
        <p className="text-sm text-gray-500 italic text-center py-6">
          No comparison data available for this category yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {entities.map((org: any) => (
            <div
              key={org.id}
              className="border border-gray-200 rounded-xl p-4 bg-white hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Stage 3 civic-integrity fix: badgeTier/trustScore/
                    matchPercentage were fabricated -- no such fields exist
                    on this table. trustRank/speedRank are the real ranking
                    fields; shown only when actually populated. */}
                {(org.trustRank || org.speedRank) && (
                  <div className="flex items-center gap-2 mb-2">
                    {org.trustRank && (
                      <Badge className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-800 border-blue-200">
                        <ShieldCheck className="w-3 h-3 mr-1 inline" />
                        Trust Rank #{org.trustRank}
                      </Badge>
                    )}
                    {org.speedRank && (
                      <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        Speed Rank #{org.speedRank}
                      </span>
                    )}
                  </div>
                )}

                <h4 className="font-bold text-gray-900 text-base mb-1">{org.name}</h4>

                <div className="space-y-1.5 my-3 text-xs text-gray-600">
                  {org.avgProcessingTimeHours != null && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      <span>
                        Avg Processing: <strong>{org.avgProcessingTimeHours} hrs</strong>
                      </span>
                    </div>
                  )}

                  {org.satisfactionRate != null && (
                    <div className="flex items-center gap-2">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>
                        Satisfaction Score: <strong>{org.satisfactionRate}%</strong>
                      </span>
                    </div>
                  )}

                  {org.specializations && org.specializations.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-1">
                      {org.specializations.map((spec: string, i: number) => (
                        <span
                          key={i}
                          className="bg-gray-100 text-gray-700 text-[10px] px-1.5 py-0.5 rounded"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <Button
                size="sm"
                variant="outline"
                className="w-full mt-3 text-xs border-blue-200 hover:bg-blue-50 text-blue-700"
                onClick={() => onSelectEntity && onSelectEntity(org)}
              >
                Select for Journey <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
