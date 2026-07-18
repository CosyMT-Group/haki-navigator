/**
 * DecisionExplainer — Explainability Engine UI
 * Stage 8: Every decision must explain itself.
 * Citizens understand why the system made a recommendation.
 */
import React, { useState } from "react";
import { CheckCircle, XCircle, ChevronDown, ChevronUp, Info, Scale, ArrowRight, Lightbulb, Shield } from "lucide-react";
import type { UDREDecisionOutput, UDRERuleResult, UDREConditionResult } from "../../../shared/udre";

interface DecisionExplainerProps {
  output: UDREDecisionOutput;
  language?: "en" | "sw";
  compact?: boolean;
}

function ConfidenceBadge({ score }: { score: number }) {
  const color = score >= 80 ? "green" : score >= 60 ? "yellow" : "red";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-${color}-100 text-${color}-700`}>
      <Shield className="w-3 h-3" />
      {score}% confidence
    </span>
  );
}

function ConditionRow({ condition }: { condition: UDREConditionResult }) {
  return (
    <div className={`flex items-start gap-2 text-xs py-1 border-b border-gray-100 last:border-0 ${condition.result ? "text-green-700" : "text-red-600"}`}>
      {condition.result
        ? <CheckCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-green-500" />
        : <XCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-red-400" />
      }
      <div className="flex-1 min-w-0">
        <span className="font-mono text-gray-500">{condition.inputSlug}</span>
        <span className="mx-1 text-gray-400">{condition.operator}</span>
        <span className="font-medium">{JSON.stringify(condition.expectedValue)}</span>
        {condition.actualValue !== undefined && (
          <span className="ml-1 text-gray-400">(got: {JSON.stringify(condition.actualValue)})</span>
        )}
        {condition.explanation && (
          <p className="text-gray-500 mt-0.5">{condition.explanation}</p>
        )}
      </div>
    </div>
  );
}

function RuleCard({ rule, expanded: defaultExpanded }: { rule: UDRERuleResult; expanded?: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded ?? rule.matched);

  return (
    <div className={`rounded-lg border ${rule.matched ? "border-green-200 bg-green-50" : "border-gray-200 bg-gray-50"} overflow-hidden`}>
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-3 p-3 text-left hover:bg-black/5 transition-colors"
      >
        {rule.matched
          ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
          : <XCircle className="w-4 h-4 text-gray-300 flex-shrink-0" />
        }
        <div className="flex-1 min-w-0">
          <span className={`text-sm font-medium ${rule.matched ? "text-green-900" : "text-gray-500"}`}>
            {rule.ruleName}
          </span>
          {!expanded && (
            <p className="text-xs text-gray-500 truncate mt-0.5">{rule.reason}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {rule.matched && <ConfidenceBadge score={rule.confidenceScore} />}
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-3 border-t border-gray-200">
          {/* Reason */}
          <p className="text-sm text-gray-700 pt-2">{rule.reason}</p>

          {/* Conditions */}
          {rule.conditionResults.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Conditions Checked</p>
              <div className="rounded border border-gray-200 bg-white divide-y divide-gray-100">
                {rule.conditionResults.map((c, i) => (
                  <ConditionRow key={i} condition={c} />
                ))}
              </div>
            </div>
          )}

          {/* Actions triggered */}
          {rule.matched && rule.actionsTriggered.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Actions Triggered</p>
              <div className="space-y-1">
                {rule.actionsTriggered.map((a, i) => (
                  <div key={i} className={`flex items-center gap-2 text-xs rounded px-2 py-1 ${a.success ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700"}`}>
                    <ArrowRight className="w-3 h-3 flex-shrink-0" />
                    <span className="font-medium">{a.actionType.replace(/_/g, " ")}</span>
                    {Boolean(a.result) && typeof a.result === "object" && (
                      <span className="text-gray-500 truncate">{String(JSON.stringify(a.result as object).slice(0, 60))}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DecisionExplainer({ output, language = "en", compact = false }: DecisionExplainerProps) {
  const [showAllRules, setShowAllRules] = useState(false);
  const [showAlternatives, setShowAlternatives] = useState(false);

  const matchedRules = output.rulesEvaluated.filter(r => r.matched);
  const unmatchedRules = output.rulesEvaluated.filter(r => !r.matched);
  const explanation = language === "sw" && output.explanationSw ? output.explanationSw : output.explanation;

  if (compact) {
    return (
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 space-y-2">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-blue-800">{explanation}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ConfidenceBadge score={output.confidenceScore} />
          <span className="text-xs text-blue-600">{matchedRules.length} rule{matchedRules.length !== 1 ? "s" : ""} matched</span>
          {output.executionTimeMs && (
            <span className="text-xs text-blue-400">{output.executionTimeMs}ms</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Decision summary */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold text-blue-900 text-sm">Why this recommendation?</h3>
            <p className="text-blue-800 text-sm mt-1 leading-relaxed">{explanation}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          <ConfidenceBadge score={output.confidenceScore} />
          <span className="text-xs text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
            {matchedRules.length} of {output.rulesEvaluated.length} rules matched
          </span>
          {output.fromCache && (
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">Cached result</span>
          )}
          {output.offlineExecution && (
            <span className="text-xs text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">Offline evaluation</span>
          )}
        </div>
      </div>

      {/* Applicable laws */}
      {output.applicableLaws && output.applicableLaws.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-3">
          <div className="flex items-center gap-2 mb-2">
            <Scale className="w-4 h-4 text-gray-500" />
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Legal Basis</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {output.applicableLaws.map((law, i) => (
              <span key={i} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">{law}</span>
            ))}
          </div>
        </div>
      )}

      {/* Matched rules */}
      {matchedRules.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Rules That Applied ({matchedRules.length})
          </p>
          <div className="space-y-2">
            {matchedRules.map((rule, i) => (
              <RuleCard key={i} rule={rule} expanded={matchedRules.length === 1} />
            ))}
          </div>
        </div>
      )}

      {/* Unmatched rules (collapsed by default) */}
      {unmatchedRules.length > 0 && (
        <div>
          <button
            onClick={() => setShowAllRules(s => !s)}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showAllRules ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showAllRules ? "Hide" : "Show"} {unmatchedRules.length} rules that did not apply
          </button>
          {showAllRules && (
            <div className="mt-2 space-y-2">
              {unmatchedRules.map((rule, i) => (
                <RuleCard key={i} rule={rule} expanded={false} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Alternative paths */}
      {output.alternativePaths.length > 0 && (
        <div>
          <button
            onClick={() => setShowAlternatives(s => !s)}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showAlternatives ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showAlternatives ? "Hide" : "Show"} {output.alternativePaths.length} alternative path{output.alternativePaths.length !== 1 ? "s" : ""}
          </button>
          {showAlternatives && (
            <div className="mt-2 space-y-2">
              {output.alternativePaths.map((path, i) => (
                <div key={i} className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                  <Info className="w-4 h-4 inline mr-1 text-yellow-500" />
                  {path.description}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
