import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RiskGauge from '../components/RiskGauge';
import ClauseCard from '../components/ClauseCard';
import QAChat from '../components/QAChat';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ArrowLeft, FileText, AlertTriangle, Loader2, Download, Trash2 } from 'lucide-react';
import { documents } from '../utils/api';
import { toast } from 'sonner';

const DocumentView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [documentData, setDocumentData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocument();
  }, [id]);

  const loadDocument = async () => {
    try {
      const response = await documents.get(id);
      setDocumentData(response.data);
    } catch (error) {
      toast.error('Failed to load document');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await documents.delete(id);
      toast.success('Document deleted');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        </div>
      </div>
    );
  }

  const { document: doc, clauses, summary, risk } = documentData || {};

  return (
    <div className="min-h-screen bg-slate-950" data-testid="document-view-page">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="text-slate-400 hover:text-white mb-4"
            data-testid="back-to-dashboard-btn"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <FileText className="h-8 w-8 text-emerald-500" />
                <h1 className="text-3xl font-bold text-white" data-testid="document-title">
                  {doc?.original_filename}
                </h1>
              </div>
              <p className="text-slate-400">
                Uploaded {new Date(doc?.created_at).toLocaleString()}
              </p>
            </div>
            
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                className="border-red-900/50 text-red-400 hover:bg-red-900/20"
                data-testid="delete-document-btn"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </div>

        {/* Risk Summary */}
        <Card className="bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700 mb-8">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="flex justify-center">
                {risk && <RiskGauge riskLevel={risk.risk_level} riskScore={risk.risk_score} />}
              </div>
              
              <div className="lg:col-span-2 space-y-4">
                <div>
                  <h3 className="text-xl font-semibold text-white mb-3">Risk Assessment</h3>
                  <p className="text-slate-300" data-testid="risk-reasoning">{risk?.reasoning}</p>
                </div>
                
                {risk?.high_risk_issues && risk.high_risk_issues.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-red-400 mb-2 flex items-center">
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      High Risk Issues
                    </h4>
                    <ul className="space-y-1" data-testid="high-risk-issues-list">
                      {risk.high_risk_issues.map((issue, idx) => (
                        <li key={idx} className="text-sm text-slate-300 flex items-start">
                          <span className="text-red-500 mr-2">\u2022</span>
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {risk?.medium_risk_issues && risk.medium_risk_issues.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-amber-400 mb-2">Medium Risk Issues</h4>
                    <ul className="space-y-1" data-testid="medium-risk-issues-list">
                      {risk.medium_risk_issues.map((issue, idx) => (
                        <li key={idx} className="text-sm text-slate-300 flex items-start">
                          <span className="text-amber-500 mr-2">\u2022</span>
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Executive Summary */}
        {summary && (
          <Card className="bg-slate-900/50 border-slate-800 mb-8" data-testid="executive-summary-card">
            <CardHeader>
              <CardTitle className="text-xl text-white">Executive Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-300 mb-4" data-testid="executive-summary-text">{summary.executive_summary}</p>
              
              {summary.key_points && summary.key_points.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-400 mb-2">Key Points</h4>
                  <ul className="space-y-1">
                    {summary.key_points.map((point, idx) => (
                      <li key={idx} className="text-sm text-slate-300 flex items-start" data-testid={`key-point-${idx}`}>
                        <span className="text-emerald-500 mr-2">\u2022</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Tabs for Clauses and Q&A */}
        <Tabs defaultValue="clauses" className="space-y-6">
          <TabsList className="bg-slate-900 border border-slate-800">
            <TabsTrigger value="clauses" className="data-[state=active]:bg-slate-800" data-testid="clauses-tab">
              Extracted Clauses ({clauses?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="qa" className="data-[state=active]:bg-slate-800" data-testid="qa-tab">
              Q&A
            </TabsTrigger>
            <TabsTrigger value="full-text" className="data-[state=active]:bg-slate-800" data-testid="full-text-tab">
              Full Document
            </TabsTrigger>
          </TabsList>

          <TabsContent value="clauses" className="space-y-4" data-testid="clauses-content">
            {clauses && clauses.length > 0 ? (
              clauses.map((clause, idx) => (
                <ClauseCard key={idx} clause={clause} risk={idx < 2 ? 'high' : idx < 5 ? 'medium' : 'low'} />
              ))
            ) : (
              <Card className="bg-slate-900/50 border-slate-800">
                <CardContent className="py-12 text-center text-slate-400">
                  No clauses extracted
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="qa" data-testid="qa-content">
            <QAChat documentId={id} />
          </TabsContent>

          <TabsContent value="full-text" data-testid="full-text-content">
            <Card className="bg-slate-900/50 border-slate-800">
              <CardHeader>
                <CardTitle className="text-xl text-white">Full Document Text</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700 max-h-96 overflow-y-auto">
                  <pre className="text-sm text-slate-300 whitespace-pre-wrap font-mono" data-testid="full-document-text">
                    {doc?.document_text}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default DocumentView;
