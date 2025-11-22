import difflib
from typing import Dict, List
from emergentintegrations.llm.chat import LlmChat, UserMessage
import os

class DocumentComparer:
    def __init__(self):
        self.api_key = os.environ.get('EMERGENT_LLM_KEY')
    
    @staticmethod
    def compare_documents(text1: str, text2: str) -> Dict:
        """Compare two document versions and generate diff"""
        # Split into lines for comparison
        lines1 = text1.splitlines()
        lines2 = text2.splitlines()
        
        # Generate diff
        differ = difflib.Differ()
        diff = list(differ.compare(lines1, lines2))
        
        # Process diff to categorize changes
        additions = []
        deletions = []
        modifications = []
        
        i = 0
        while i < len(diff):
            line = diff[i]
            if line.startswith('+ '):
                additions.append(line[2:])
            elif line.startswith('- '):
                # Check if next line is an addition (modification)
                if i + 1 < len(diff) and diff[i + 1].startswith('+ '):
                    modifications.append({
                        "old": line[2:],
                        "new": diff[i + 1][2:]
                    })
                    i += 1  # Skip next line
                else:
                    deletions.append(line[2:])
            i += 1
        
        return {
            "additions": additions[:50],  # Limit for display
            "deletions": deletions[:50],
            "modifications": modifications[:50],
            "summary": {
                "total_additions": len(additions),
                "total_deletions": len(deletions),
                "total_modifications": len(modifications)
            }
        }
    
    async def analyze_legal_significance(self, diff_data: Dict) -> str:
        """Use AI to analyze legal significance of changes"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id="doc_comparison",
            system_message="You are a legal expert analyzing document changes."
        ).with_model("openai", "gpt-5.1")
        
        additions_sample = '\n'.join(diff_data['additions'][:10])
        deletions_sample = '\n'.join(diff_data['deletions'][:10])
        
        prompt = f"""Analyze the legal significance of these contract changes:

Additions ({diff_data['summary']['total_additions']} total):
{additions_sample}

Deletions ({diff_data['summary']['total_deletions']} total):
{deletions_sample}

Provide:
1. Overall impact assessment (Critical/Significant/Minor)
2. Key legal implications
3. Recommendations
"""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        return response