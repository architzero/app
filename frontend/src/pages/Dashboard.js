import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { FileText, AlertTriangle, TrendingUp, Upload, Eye } from 'lucide-react';
import { dashboard } from '../utils/api';
import { toast } from 'sonner';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboard.getStats();
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <div className="text-slate-400">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950" data-testid="dashboard-page">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-slate-400">Overview of your legal document analysis</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700" data-testid="stat-total-docs">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Total Documents</p>
                  <p className="text-3xl font-bold text-white">{stats?.total_documents || 0}</p>
                </div>
                <div className="bg-emerald-500/10 p-3 rounded-lg">
                  <FileText className="h-6 w-6 text-emerald-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-900/40 to-slate-800 border-red-800/50" data-testid="stat-high-risk">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-300/70 mb-1">High Risk</p>
                  <p className="text-3xl font-bold text-red-400">{stats?.high_risk_count || 0}</p>
                </div>
                <div className="bg-red-500/10 p-3 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-red-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-900/40 to-slate-800 border-amber-800/50" data-testid="stat-medium-risk">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-amber-300/70 mb-1">Medium Risk</p>
                  <p className="text-3xl font-bold text-amber-400">{stats?.medium_risk_count || 0}</p>
                </div>
                <div className="bg-amber-500/10 p-3 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-amber-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-900/40 to-slate-800 border-emerald-800/50" data-testid="stat-low-risk">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-emerald-300/70 mb-1">Low Risk</p>
                  <p className="text-3xl font-bold text-emerald-400">{stats?.low_risk_count || 0}</p>
                </div>
                <div className="bg-emerald-500/10 p-3 rounded-lg">
                  <FileText className="h-6 w-6 text-emerald-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* High Risk Documents */}
          <Card className="bg-slate-900/50 border-slate-800" data-testid="high-risk-panel">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center">
                <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
                High Risk Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.high_risk_documents && stats.high_risk_documents.length > 0 ? (
                <div className="space-y-3">
                  {stats.high_risk_documents.map((doc, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-red-900/30 hover:bg-slate-800 transition-colors cursor-pointer"
                      onClick={() => navigate(`/documents/${doc.document_id}`)}
                      data-testid={`high-risk-doc-${index}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{doc.filename}</p>
                        <p className="text-xs text-slate-400 mt-1">Risk Score: {doc.risk_score}/100</p>
                      </div>
                      <Badge className="bg-red-500/10 text-red-500 border-red-500/20">
                        {doc.risk_level}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <p>No high-risk documents found</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Uploads */}
          <Card className="bg-slate-900/50 border-slate-800" data-testid="recent-uploads-panel">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center justify-between">
                <span className="flex items-center">
                  <FileText className="h-5 w-5 text-emerald-500 mr-2" />
                  Recent Uploads
                </span>
                <Button
                  size="sm"
                  onClick={() => navigate('/upload')}
                  className="bg-emerald-600 hover:bg-emerald-700"
                  data-testid="upload-new-btn"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.recent_uploads && stats.recent_uploads.length > 0 ? (
                <div className="space-y-3">
                  {stats.recent_uploads.map((doc, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer"
                      onClick={() => navigate(`/documents/${doc.id}`)}
                      data-testid={`recent-doc-${index}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{doc.original_filename}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {new Date(doc.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                          {doc.processing_status}
                        </Badge>
                        <Eye className="h-4 w-4 text-slate-400" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <Upload className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No documents yet</p>
                  <Button
                    size="sm"
                    onClick={() => navigate('/upload')}
                    className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                  >
                    Upload Your First Document
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
