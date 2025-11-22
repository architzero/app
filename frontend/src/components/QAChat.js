import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Send, Loader2, FileText } from 'lucide-react';
import { documents } from '../utils/api';
import { toast } from 'sonner';

const QAChat = ({ documentId }) => {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadHistory();
  }, [documentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const loadHistory = async () => {
    try {
      const response = await documents.getQAHistory(documentId);
      setHistory(response.data);
    } catch (error) {
      console.error('Failed to load Q&A history');
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    setLoading(true);
    try {
      const response = await documents.askQuestion(documentId, question);
      setHistory([...history, {
        question,
        answer: response.data.answer,
        sources: response.data.sources || [],
        created_at: new Date().toISOString()
      }]);
      setQuestion('');
    } catch (error) {
      toast.error('Failed to get answer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-slate-900/50 border-slate-800 p-6" data-testid="qa-chat">
      <h3 className="text-xl font-semibold text-white mb-4">Ask Questions About This Contract</h3>
      
      <div className="space-y-4 max-h-96 overflow-y-auto mb-4 pr-2" data-testid="qa-history">
        {history.length === 0 ? (
          <div className="text-center text-slate-400 py-8">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No questions yet. Ask anything about this contract!</p>
          </div>
        ) : (
          history.map((qa, index) => (
            <div key={index} className="space-y-3" data-testid={`qa-pair-${index}`}>
              <div className="flex justify-end">
                <div className="bg-emerald-600 text-white rounded-lg px-4 py-2 max-w-[80%]">
                  <p className="text-sm" data-testid={`question-${index}`}>{qa.question}</p>
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-slate-800 text-slate-200 rounded-lg px-4 py-2 max-w-[80%]">
                  <p className="text-sm whitespace-pre-wrap" data-testid={`answer-${index}`}>{qa.answer}</p>
                  {qa.sources && qa.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-700">
                      <p className="text-xs text-slate-400">Sources: {qa.sources.length} reference(s)</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleAsk} className="flex space-x-2">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about this contract..."
          className="flex-1 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
          disabled={loading}
          data-testid="qa-input"
        />
        <Button
          type="submit"
          disabled={loading || !question.trim()}
          className="bg-emerald-600 hover:bg-emerald-700"
          data-testid="qa-submit-btn"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </Card>
  );
};

export default QAChat;