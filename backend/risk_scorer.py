from typing import Dict, List, Tuple
import re

class RiskScorer:
    # Rule-based risk patterns
    HIGH_RISK_PATTERNS = [
        (r"unlimited liability", "Unlimited liability without cap"),
        (r"no limit.*liability", "No liability limit specified"),
        (r"perpetual.*confidentiality", "Perpetual confidentiality obligations"),
        (r"non-compete.*worldwide", "Worldwide non-compete clause"),
        (r"auto.*renew.*without.*notice", "Auto-renewal without notice"),
        (r"unilateral.*termination", "Unilateral termination rights"),
        (r"no.*indemnity.*cap", "Uncapped indemnification"),
    ]
    
    MEDIUM_RISK_PATTERNS = [
        (r"[0-9]+\s+year.*non-compete", "Long-term non-compete period"),
        (r"limited.*indemnity", "Indemnity with limitations"),
        (r"30.*day.*termination", "Short termination notice period"),
        (r"governing law.*foreign", "Foreign governing law"),
        (r"mandatory.*arbitration", "Mandatory arbitration clause"),
    ]
    
    @staticmethod
    def calculate_risk_score(document_text: str, clauses: List[Dict]) -> Dict:
        """Calculate risk score based on rules and patterns"""
        high_risk_issues = []
        medium_risk_issues = []
        low_risk_items = []
        
        text_lower = document_text.lower()
        
        # Check high risk patterns
        for pattern, reason in RiskScorer.HIGH_RISK_PATTERNS:
            if re.search(pattern, text_lower):
                high_risk_issues.append(reason)
        
        # Check medium risk patterns
        for pattern, reason in RiskScorer.MEDIUM_RISK_PATTERNS:
            if re.search(pattern, text_lower):
                medium_risk_issues.append(reason)
        
        # Analyze specific clauses
        for clause in clauses:
            clause_text = clause.get('text', '').lower()
            clause_type = clause.get('type', '')
            
            # Liability clause checks
            if clause_type.lower() == 'liability':
                if 'unlimited' in clause_text or 'no cap' in clause_text:
                    high_risk_issues.append(f"Unlimited liability in {clause_type} clause")
                elif 'limited to' in clause_text:
                    low_risk_items.append(f"Capped liability in {clause_type} clause")
            
            # Termination clause checks
            if clause_type.lower() == 'termination':
                if 'immediate' in clause_text or 'without notice' in clause_text:
                    high_risk_issues.append(f"Immediate termination rights")
                elif 'mutual' in clause_text:
                    low_risk_items.append(f"Mutual termination rights")
            
            # Confidentiality checks
            if clause_type.lower() == 'confidentiality':
                if 'perpetual' in clause_text or 'indefinite' in clause_text:
                    high_risk_issues.append(f"Perpetual confidentiality obligations")
                elif 'years' in clause_text:
                    medium_risk_issues.append(f"Long-term confidentiality period")
        
        # Calculate overall score
        total_issues = len(high_risk_issues) + len(medium_risk_issues)
        if len(high_risk_issues) >= 3:
            risk_level = "HIGH"
            score = 85 + min(len(high_risk_issues) * 5, 15)
        elif len(high_risk_issues) >= 1:
            risk_level = "HIGH"
            score = 70 + len(high_risk_issues) * 5
        elif len(medium_risk_issues) >= 3:
            risk_level = "MEDIUM"
            score = 50 + len(medium_risk_issues) * 5
        elif len(medium_risk_issues) >= 1:
            risk_level = "MEDIUM"
            score = 35 + len(medium_risk_issues) * 5
        else:
            risk_level = "LOW"
            score = 20
        
        return {
            "risk_level": risk_level,
            "risk_score": min(score, 100),
            "high_risk_issues": high_risk_issues,
            "medium_risk_issues": medium_risk_issues,
            "low_risk_items": low_risk_items,
            "reasoning": RiskScorer._generate_reasoning(risk_level, high_risk_issues, medium_risk_issues)
        }
    
    @staticmethod
    def _generate_reasoning(risk_level: str, high_issues: List, medium_issues: List) -> str:
        """Generate human-readable reasoning for risk score"""
        if risk_level == "HIGH":
            return f"This contract contains {len(high_issues)} high-risk issue(s) that require immediate attention. Key concerns include: {', '.join(high_issues[:3])}."
        elif risk_level == "MEDIUM":
            return f"This contract has {len(medium_issues)} medium-risk issue(s) that should be reviewed. Areas of concern: {', '.join(medium_issues[:3])}."
        else:
            return "This contract appears to have standard terms with minimal risk concerns. Recommended for routine approval."