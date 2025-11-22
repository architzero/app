from fastapi import FastAPI, APIRouter, File, UploadFile, Depends, HTTPException, Form
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import shutil

# Import custom modules
from auth import hash_password, verify_password, create_access_token, get_current_user
from document_processor import DocumentProcessor
from ai_analyzer import AIAnalyzer
from risk_scorer import RiskScorer
from rag_engine import RAGEngine
from document_comparer import DocumentComparer

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'legal_doc_analyzer')]

# Create uploads directory
UPLOAD_DIR = Path(os.environ.get('UPLOAD_DIR', '/app/backend/uploads'))
UPLOAD_DIR.mkdir(exist_ok=True)

# Initialize services
ai_analyzer = AIAnalyzer()
risk_scorer = RiskScorer()
rag_engine = RAGEngine()
doc_comparer = DocumentComparer()

# Create the main app
app = FastAPI(title="Legal Document Analyzer API")
api_router = APIRouter(prefix="/api")

# Pydantic Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = "Editor"  # Admin/Editor/Viewer

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    role: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Document(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    filename: str
    original_filename: str
    file_path: str
    document_text: str
    is_scanned: bool = False
    processing_status: str = "completed"  # pending/processing/completed/failed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClauseExtraction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    clause_type: str
    clause_text: str
    summary: str
    location: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RiskScore(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    risk_level: str  # HIGH/MEDIUM/LOW
    risk_score: int  # 0-100
    high_risk_issues: List[str] = []
    medium_risk_issues: List[str] = []
    low_risk_items: List[str] = []
    reasoning: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Summary(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    executive_summary: str
    detailed_summary: str
    key_points: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QAQuery(BaseModel):
    question: str

class QAPair(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    question: str
    answer: str
    sources: List[dict] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AuditLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    action: str
    resource_type: str
    resource_id: str
    details: str = ""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Helper function for audit logging
async def log_audit(user_id: str, action: str, resource_type: str, resource_id: str, details: str = ""):
    log = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details
    )
    doc = log.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.audit_logs.insert_one(doc)

# Authentication Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role
    )
    user_dict = user.model_dump()
    user_dict['password_hash'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create token
    token = create_access_token({"user_id": user.id, "email": user.email, "role": user.role})
    
    return {
        "token": token,
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    # Find user
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not verify_password(credentials.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create token
    token = create_access_token({
        "user_id": user_doc['id'],
        "email": user_doc['email'],
        "role": user_doc['role']
    })
    
    await log_audit(user_doc['id'], "login", "user", user_doc['id'])
    
    return {
        "token": token,
        "user": {
            "id": user_doc['id'],
            "email": user_doc['email'],
            "full_name": user_doc['full_name'],
            "role": user_doc['role']
        }
    }

@api_router.get("/auth/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password_hash": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return user_doc

# Document Routes
@api_router.post("/documents/upload")
async def upload_document(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    # Validate file type
    allowed_extensions = ['pdf', 'docx', 'doc']
    file_ext = file.filename.split('.')[-1].lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Unsupported file type")
    
    # Save file
    doc_id = str(uuid.uuid4())
    filename = f"{doc_id}_{file.filename}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    try:
        # Process document
        processed = DocumentProcessor.process_document(str(file_path), file.filename)
        
        # Create document record
        document = Document(
            id=doc_id,
            user_id=current_user['user_id'],
            filename=filename,
            original_filename=file.filename,
            file_path=str(file_path),
            document_text=processed['text'],
            is_scanned=processed.get('is_scanned', False),
            processing_status="processing"
        )
        
        doc_dict = document.model_dump()
        doc_dict['created_at'] = doc_dict['created_at'].isoformat()
        doc_dict['updated_at'] = doc_dict['updated_at'].isoformat()
        await db.documents.insert_one(doc_dict)
        
        # Start AI processing (async)
        # Extract clauses
        clauses = await ai_analyzer.extract_clauses(processed['text'], doc_id)
        
        # Save clauses
        for clause in clauses:
            clause_obj = ClauseExtraction(
                document_id=doc_id,
                clause_type=clause.get('type', 'General'),
                clause_text=clause.get('text', ''),
                summary=clause.get('summary', ''),
                location=clause.get('location', '')
            )
            clause_dict = clause_obj.model_dump()
            clause_dict['created_at'] = clause_dict['created_at'].isoformat()
            await db.clause_extractions.insert_one(clause_dict)
        
        # Generate summary
        summary_data = await ai_analyzer.generate_summary(processed['text'], doc_id)
        summary = Summary(
            document_id=doc_id,
            executive_summary=summary_data.get('executive_summary', ''),
            detailed_summary=summary_data.get('detailed_summary', ''),
            key_points=summary_data.get('key_points', [])
        )
        summary_dict = summary.model_dump()
        summary_dict['created_at'] = summary_dict['created_at'].isoformat()
        await db.summaries.insert_one(summary_dict)
        
        # Calculate risk score
        risk_data = risk_scorer.calculate_risk_score(processed['text'], clauses)
        risk = RiskScore(
            document_id=doc_id,
            risk_level=risk_data['risk_level'],
            risk_score=risk_data['risk_score'],
            high_risk_issues=risk_data['high_risk_issues'],
            medium_risk_issues=risk_data['medium_risk_issues'],
            low_risk_items=risk_data['low_risk_items'],
            reasoning=risk_data['reasoning']
        )
        risk_dict = risk.model_dump()
        risk_dict['created_at'] = risk_dict['created_at'].isoformat()
        await db.risk_scores.insert_one(risk_dict)
        
        # Index for RAG
        await rag_engine.index_document(doc_id, processed['text'], clauses)
        
        # Update document status
        await db.documents.update_one(
            {"id": doc_id},
            {"$set": {"processing_status": "completed"}}
        )
        
        await log_audit(current_user['user_id'], "upload", "document", doc_id, file.filename)
        
        return {
            "document_id": doc_id,
            "filename": file.filename,
            "status": "completed"
        }
    
    except Exception as e:
        # Update status to failed
        await db.documents.update_one(
            {"id": doc_id},
            {"$set": {"processing_status": "failed"}}
        )
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@api_router.get("/documents")
async def get_documents(current_user: dict = Depends(get_current_user)):
    documents = await db.documents.find(
        {"user_id": current_user['user_id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return documents

@api_router.get("/documents/{document_id}")
async def get_document(document_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.documents.find_one({"id": document_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Get clauses
    clauses = await db.clause_extractions.find({"document_id": document_id}, {"_id": 0}).to_list(100)
    
    # Get summary
    summary = await db.summaries.find_one({"document_id": document_id}, {"_id": 0})
    
    # Get risk score
    risk = await db.risk_scores.find_one({"document_id": document_id}, {"_id": 0})
    
    await log_audit(current_user['user_id'], "view", "document", document_id)
    
    return {
        "document": doc,
        "clauses": clauses,
        "summary": summary,
        "risk": risk
    }

@api_router.delete("/documents/{document_id}")
async def delete_document(document_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.documents.find_one({"id": document_id, "user_id": current_user['user_id']})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file
    try:
        os.remove(doc['file_path'])
    except:
        pass
    
    # Delete from database
    await db.documents.delete_one({"id": document_id})
    await db.clause_extractions.delete_many({"document_id": document_id})
    await db.summaries.delete_many({"document_id": document_id})
    await db.risk_scores.delete_many({"document_id": document_id})
    await db.qa_pairs.delete_many({"document_id": document_id})
    
    await log_audit(current_user['user_id'], "delete", "document", document_id)
    
    return {"message": "Document deleted successfully"}

# Q&A Routes
@api_router.post("/documents/{document_id}/qa")
async def ask_question(document_id: str, query: QAQuery, current_user: dict = Depends(get_current_user)):
    # Verify document exists
    doc = await db.documents.find_one({"id": document_id, "user_id": current_user['user_id']})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Query using RAG
    result = await rag_engine.query_document(document_id, query.question)
    
    # Save Q&A pair
    qa = QAPair(
        document_id=document_id,
        question=query.question,
        answer=result['answer'],
        sources=result.get('sources', [])
    )
    qa_dict = qa.model_dump()
    qa_dict['created_at'] = qa_dict['created_at'].isoformat()
    await db.qa_pairs.insert_one(qa_dict)
    
    return result

@api_router.get("/documents/{document_id}/qa-history")
async def get_qa_history(document_id: str, current_user: dict = Depends(get_current_user)):
    # Verify document access
    doc = await db.documents.find_one({"id": document_id, "user_id": current_user['user_id']})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    qa_history = await db.qa_pairs.find({"document_id": document_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return qa_history

# Document Comparison
@api_router.post("/documents/compare")
async def compare_documents(doc1_id: str = Form(...), doc2_id: str = Form(...), current_user: dict = Depends(get_current_user)):
    # Get documents
    doc1 = await db.documents.find_one({"id": doc1_id, "user_id": current_user['user_id']})
    doc2 = await db.documents.find_one({"id": doc2_id, "user_id": current_user['user_id']})
    
    if not doc1 or not doc2:
        raise HTTPException(status_code=404, detail="One or both documents not found")
    
    # Compare
    diff_data = doc_comparer.compare_documents(doc1['document_text'], doc2['document_text'])
    
    # Analyze significance
    analysis = await doc_comparer.analyze_legal_significance(diff_data)
    
    return {
        "diff": diff_data,
        "legal_analysis": analysis
    }

# Dashboard/Analytics
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Total documents
    total_docs = await db.documents.count_documents({"user_id": current_user['user_id']})
    
    # High risk documents
    high_risk_docs = await db.risk_scores.find({"risk_level": "HIGH"}).to_list(100)
    user_high_risk = []
    for risk in high_risk_docs:
        doc = await db.documents.find_one({"id": risk['document_id'], "user_id": current_user['user_id']})
        if doc:
            user_high_risk.append({
                "document_id": risk['document_id'],
                "filename": doc['original_filename'],
                "risk_score": risk['risk_score'],
                "risk_level": risk['risk_level']
            })
    
    # Recent uploads
    recent = await db.documents.find(
        {"user_id": current_user['user_id']},
        {"_id": 0, "id": 1, "original_filename": 1, "created_at": 1, "processing_status": 1}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    # Risk distribution
    high_count = len(user_high_risk)
    medium_risks = await db.risk_scores.find({"risk_level": "MEDIUM"}).to_list(100)
    medium_count = 0
    for risk in medium_risks:
        doc = await db.documents.find_one({"id": risk['document_id'], "user_id": current_user['user_id']})
        if doc:
            medium_count += 1
    low_count = total_docs - high_count - medium_count
    
    return {
        "total_documents": total_docs,
        "high_risk_count": high_count,
        "medium_risk_count": medium_count,
        "low_risk_count": low_count,
        "high_risk_documents": user_high_risk[:5],
        "recent_uploads": recent
    }

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()