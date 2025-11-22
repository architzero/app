import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer
from typing import List, Dict
import os
from emergentintegrations.llm.chat import LlmChat, UserMessage

class RAGEngine:
    def __init__(self):
        self.chroma_client = chromadb.PersistentClient(
            path="/app/backend/chromadb_data",
            settings=Settings(anonymized_telemetry=False)
        )
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        self.api_key = os.environ.get('EMERGENT_LLM_KEY')
    
    def create_document_collection(self, document_id: str):
        """Create or get collection for a document"""
        try:
            collection = self.chroma_client.get_collection(name=f"doc_{document_id}")
        except:
            collection = self.chroma_client.create_collection(name=f"doc_{document_id}")
        return collection
    
    async def index_document(self, document_id: str, document_text: str, clauses: List[Dict]):
        """Index document and clauses for RAG"""
        collection = self.create_document_collection(document_id)
        
        # Index full document in chunks
        chunks = self._chunk_text(document_text, chunk_size=500)
        for i, chunk in enumerate(chunks):
            embedding = self.embedding_model.encode(chunk).tolist()
            collection.add(
                embeddings=[embedding],
                documents=[chunk],
                ids=[f"chunk_{i}"],
                metadatas=[{"type": "document_chunk", "chunk_id": i}]
            )
        
        # Index individual clauses
        for i, clause in enumerate(clauses):
            clause_text = f"{clause['type']}: {clause['text']} Summary: {clause['summary']}"
            embedding = self.embedding_model.encode(clause_text).tolist()
            collection.add(
                embeddings=[embedding],
                documents=[clause_text],
                ids=[f"clause_{i}"],
                metadatas={
                    "type": "clause",
                    "clause_type": clause['type'],
                    "clause_id": i
                }
            )
    
    async def query_document(self, document_id: str, question: str) -> Dict:
        """Query document using RAG"""
        try:
            collection = self.chroma_client.get_collection(name=f"doc_{document_id}")
        except:
            return {
                "answer": "Document not indexed for Q&A",
                "sources": []
            }
        
        # Generate query embedding
        query_embedding = self.embedding_model.encode(question).tolist()
        
        # Retrieve relevant chunks
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=5
        )
        
        if not results['documents'] or len(results['documents'][0]) == 0:
            return {
                "answer": "No relevant information found",
                "sources": []
            }
        
        # Get context from retrieved chunks
        context_chunks = results['documents'][0]
        context = "\n\n".join(context_chunks)
        
        # Generate answer using LLM
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"qa_{document_id}",
            system_message="You are a legal expert answering questions about contracts. Provide accurate, concise answers based solely on the provided context."
        ).with_model("openai", "gpt-5.1")
        
        prompt = f"""Based on the following contract excerpts, answer this question:

Question: {question}

Context:
{context}

Provide a clear, direct answer. If the information is not in the context, say so.
"""
        
        message = UserMessage(text=prompt)
        answer = await chat.send_message(message)
        
        return {
            "answer": answer,
            "sources": [{
                "text": chunk[:200] + "...",
                "metadata": results['metadatas'][0][i]
            } for i, chunk in enumerate(context_chunks)]
        }
    
    @staticmethod
    def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """Split text into overlapping chunks"""
        words = text.split()
        chunks = []
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            chunks.append(chunk)
        return chunks