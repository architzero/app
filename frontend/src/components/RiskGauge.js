import React from 'react';
import { AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';

const RiskGauge = ({ riskLevel, riskScore }) => {
  const getColor = () => {
    if (riskLevel === 'HIGH') return { bg: 'bg-red-500', text: 'text-red-500', border: 'border-red-500' };
    if (riskLevel === 'MEDIUM') return { bg: 'bg-amber-500', text: 'text-amber-500', border: 'border-amber-500' };
    return { bg: 'bg-emerald-500', text: 'text-emerald-500', border: 'border-emerald-500' };
  };

  const getIcon = () => {
    if (riskLevel === 'HIGH') return <AlertTriangle className="h-12 w-12" />;
    if (riskLevel === 'MEDIUM') return <AlertCircle className="h-12 w-12" />;
    return <CheckCircle className="h-12 w-12" />;
  };

  const colors = getColor();
  const percentage = (riskScore / 100) * 360;

  return (
    <div className="flex flex-col items-center space-y-4" data-testid="risk-gauge">
      <div className="relative w-40 h-40">
        <svg className="w-full h-full transform -rotate-90">
          {/* Background circle */}
          <circle
            cx="80"
            cy="80"
            r="70"
            stroke="currentColor"
            strokeWidth="12"
            fill="none"
            className="text-slate-700"
          />
          {/* Progress circle */}
          <circle
            cx="80"
            cy="80"
            r="70"
            stroke="currentColor"
            strokeWidth="12"
            fill="none"
            strokeDasharray={`${percentage} 440`}
            className={colors.text}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className={colors.text}>{getIcon()}</div>
          <div className="text-2xl font-bold text-white" data-testid="risk-score">{riskScore}</div>
        </div>
      </div>
      
      <div className="text-center">
        <div className={`text-2xl font-bold ${colors.text}`} data-testid="risk-level">
          {riskLevel} RISK
        </div>
      </div>
    </div>
  );
};

export default RiskGauge;