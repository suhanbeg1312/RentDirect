import { CheckCircle2, HelpCircle, MinusCircle } from 'lucide-react';
import type { CostConfidence } from '../shared/types.ts';

interface CostConfidenceTextProps {
  confidence: CostConfidence;
  compact?: boolean;
}

export function CostConfidenceText({
  confidence,
  compact = false,
}: CostConfidenceTextProps) {
  if (confidence === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
        <span>Confirmed</span>
      </span>
    );
  }
  if (confidence === 'estimated') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 whitespace-nowrap">
        <HelpCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        <span>Estimated</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 whitespace-nowrap">
      <MinusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      <span>{compact ? 'Unlisted' : 'Not provided'}</span>
    </span>
  );
}
