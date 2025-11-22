from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
import json
from typing import Dict, List

class AIAnalyzer:
    def __init__(self):
        self.api_key = os.environ.get('EMERGENT_LLM_KEY')
        
    async def extract_clauses(self, document_text: str, document_id: str) -> List[Dict]:
        """Extract key clauses from contract using GPT-5.1"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"clause_extraction_{document_id}",
            system_message="You are a legal expert specialized in contract analysis. Extract key clauses from contracts."
        ).with_model("openai", "gpt-5.1")
        
        prompt = f"""Analyze this legal document and extract the following key clauses if they exist. For each clause found, provide:
1. Clause Type (e.g., Payment, Termination, Liability, Confidentiality, IP Rights, Governing Law, Indemnity, Dispute Resolution)
2. Clause Text (exact text from document)
3. Brief Summary (2-3 sentences)
4. Location (approximate section or paragraph)

Document:
{document_text[:8000]}  

Return as JSON array with format:
[
  {{
    "type": "clause_type",
    "text": "exact clause text",
    "summary": "brief summary",
    "location": "section/paragraph"
  }}
]
"""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        try:
            # Extract JSON from response
            response_text = response.strip()
            if '```json' in response_text:
                response_text = response_text.split('```json')[1].split('```')[0].strip()
            elif '```' in response_text:
                response_text = response_text.split('```')[1].split('```')[0].strip()
            
            clauses = json.loads(response_text)
            return clauses
        except:
            # Fallback parsing
            return [{
                "type": "General",
                "text": document_text[:500],
                "summary": "Failed to parse AI response",
                "location": "Document"
            }]
    
    async def generate_summary(self, document_text: str, document_id: str) -> Dict:
        """Generate executive summary and detailed summary"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"summary_{document_id}",
            system_message="You are a legal expert providing clear, concise contract summaries."
        ).with_model("openai", "gpt-5.1")
        
        prompt = f"""Provide two types of summaries for this legal document:

1. Executive Summary: 3-5 sentences highlighting the most critical aspects
2. Detailed Summary: Comprehensive clause-by-clause breakdown

Document:
{document_text[:8000]}

Return as JSON:
{{
  "executive_summary": "3-5 sentence overview",
  "detailed_summary": "comprehensive breakdown",
  "key_points": ["point1", "point2", "point3"]
}}
"""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        try:
            response_text = response.strip()
            if '```json' in response_text:
                response_text = response_text.split('```json')[1].split('```')[0].strip()
            elif '```' in response_text:
                response_text = response_text.split('```')[1].split('```')[0].strip()
            
            summary = json.loads(response_text)
            return summary
        except:
            return {
                "executive_summary": "Contract analysis in progress",
                "detailed_summary": "Detailed analysis pending",
                "key_points": []
            }
    
    async def suggest_improvements(self, clause_text: str, clause_type: str) -> str:
        """Suggest improvements for a specific clause"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"improvement_{clause_type}",
            system_message="You are a legal advisor providing practical improvement suggestions."
        ).with_model("openai", "gpt-5.1")
        
        prompt = f"""Analyze this {clause_type} clause and suggest improvements:

Clause:
{clause_text}

Provide 2-3 specific, actionable improvement suggestions.
"""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        return response