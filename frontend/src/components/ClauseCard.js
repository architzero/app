import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { AlertTriangle, Info, CheckCircle } from 'lucide-react';

const ClauseCard = ({ clause, risk }) => {
  const getRiskColor = () => {
    if (risk === 'high') return 'bg-red-500/10 text-red-500 border-red-500/20';
    if (risk === 'medium') return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
  };

  const getIcon = () => {
    if (risk === 'high') return <AlertTriangle className="h-4 w-4" />;
    if (risk === 'medium') return <Info className="h-4 w-4" />;
    return <CheckCircle className="h-4 w-4" />;
  };

  return (
    <Card className="border-slate-800 bg-slate-900/50 hover:bg-slate-900 transition-colors" data-testid="clause-card">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg text-white flex items-center space-x-2">
              <span data-testid="clause-type">{clause.clause_type || clause.type}</span>
            </CardTitle>
            <div className="text-xs text-slate-400 mt-1" data-testid="clause-location">
              {clause.location}
            </div>
          </div>
          {risk && (
            <Badge className={`${getRiskColor()} flex items-center space-x-1`} data-testid="clause-risk-badge">
              {getIcon()}
              <span>{risk.toUpperCase()}</span>
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700">
          <div className="text-sm text-slate-300 italic line-clamp-3" data-testid="clause-text">
            "{clause.clause_text || clause.text}"
          </div>
        </div>
        
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400 uppercase">AI Summary</div>
          <p className="text-sm text-slate-300" data-testid="clause-summary">{clause.summary}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClauseCard;