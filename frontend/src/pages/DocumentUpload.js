import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Upload, FileText, CheckCircle, Loader2, X } from 'lucide-react';
import { documents } from '../utils/api';
import { toast } from 'sonner';

const DocumentUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (selectedFile) => {
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'];
    
    if (!allowedTypes.includes(selectedFile.type)) {
      toast.error('Only PDF and DOCX files are supported');
      return;
    }
    
    if (selectedFile.size > 50 * 1024 * 1024) { // 50MB limit
      toast.error('File size must be less than 50MB');
      return;
    }
    
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setUploading(true);
    try {
      const response = await documents.upload(file);
      toast.success('Document uploaded and processed successfully!');
      navigate(`/documents/${response.data.document_id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950" data-testid="upload-page">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Upload Document</h1>
          <p className="text-slate-400">Upload a legal contract for AI-powered analysis</p>
        </div>

        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-xl text-white">Choose Document</CardTitle>
          </CardHeader>
          <CardContent>
            {!file ? (
              <div
                className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-500/5'
                    : 'border-slate-700 hover:border-slate-600'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                data-testid="upload-dropzone"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={handleChange}
                  className="hidden"
                  data-testid="file-input"
                />
                
                <Upload className="h-16 w-16 mx-auto mb-4 text-slate-400" />
                <h3 className="text-lg font-semibold text-white mb-2">
                  Drag and drop your file here
                </h3>
                <p className="text-sm text-slate-400 mb-4">
                  or
                </p>
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-emerald-600 hover:bg-emerald-700"
                  data-testid="choose-file-btn"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Choose File
                </Button>
                <p className="text-xs text-slate-500 mt-4">
                  Supported formats: PDF, DOCX (Max 50MB)
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700" data-testid="selected-file-card">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="bg-emerald-500/10 p-2 rounded">
                      <FileText className="h-6 w-6 text-emerald-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate" data-testid="selected-filename">
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  {!uploading && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                      className="text-slate-400 hover:text-white"
                      data-testid="remove-file-btn"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {uploading && (
                  <div className="bg-slate-800/50 rounded-lg p-6 border border-slate-700" data-testid="processing-status">
                    <div className="flex items-center space-x-3 mb-4">
                      <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
                      <span className="text-white font-medium">Processing Document...</span>
                    </div>
                    <div className="space-y-2 text-sm text-slate-400">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                        <span>Extracting text</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                        <span>Analyzing clauses with AI</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="h-4 w-4 border-2 border-slate-600 rounded-full" />
                        <span>Calculating risk score</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="h-4 w-4 border-2 border-slate-600 rounded-full" />
                        <span>Generating summary</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="h-4 w-4 border-2 border-slate-600 rounded-full" />
                        <span>Indexing for Q&A</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex space-x-3">
                  <Button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    data-testid="upload-submit-btn"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload & Analyze
                      </>
                    )}
                  </Button>
                  {!uploading && (
                    <Button
                      variant="outline"
                      onClick={removeFile}
                      className="border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <Card className="bg-slate-900/30 border-slate-800">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="bg-emerald-500/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <FileText className="h-6 w-6 text-emerald-500" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Clause Extraction</h3>
                <p className="text-xs text-slate-400">
                  AI identifies key contract clauses automatically
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/30 border-slate-800">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="bg-amber-500/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="h-6 w-6 text-amber-500" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Risk Analysis</h3>
                <p className="text-xs text-slate-400">
                  Comprehensive risk scoring and assessment
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/30 border-slate-800">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="bg-blue-500/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Upload className="h-6 w-6 text-blue-500" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Q&A Ready</h3>
                <p className="text-xs text-slate-400">
                  Ask questions about your contract instantly
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DocumentUpload;
