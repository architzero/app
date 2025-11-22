import os
import PyPDF2
from docx import Document
import pytesseract
from PIL import Image
import io
from typing import Tuple

class DocumentProcessor:
    @staticmethod
    def extract_text_from_pdf(file_path: str) -> Tuple[str, bool]:
        """Extract text from PDF. Returns (text, is_scanned)"""
        try:
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                text = ""
                for page in pdf_reader.pages:
                    page_text = page.extract_text()
                    text += page_text + "\n"
                
                # If very little text extracted, likely scanned
                if len(text.strip()) < 100:
                    return DocumentProcessor.extract_text_from_scanned_pdf(file_path), True
                return text, False
        except Exception as e:
            raise Exception(f"Error extracting text from PDF: {str(e)}")
    
    @staticmethod
    def extract_text_from_scanned_pdf(file_path: str) -> str:
        """Extract text from scanned PDF using OCR"""
        try:
            # For scanned PDFs, we'd use pdf2image + tesseract
            # Simplified version - in production use pdf2image
            from pdf2image import convert_from_path
            images = convert_from_path(file_path)
            text = ""
            for image in images:
                text += pytesseract.image_to_string(image) + "\n"
            return text
        except ImportError:
            # Fallback if pdf2image not available
            return "[OCR not fully configured - install pdf2image]"
        except Exception as e:
            raise Exception(f"Error performing OCR: {str(e)}")
    
    @staticmethod
    def extract_text_from_docx(file_path: str) -> str:
        """Extract text from DOCX file"""
        try:
            doc = Document(file_path)
            text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
            return text
        except Exception as e:
            raise Exception(f"Error extracting text from DOCX: {str(e)}")
    
    @staticmethod
    def process_document(file_path: str, filename: str) -> dict:
        """Process document and extract text based on file type"""
        ext = filename.lower().split('.')[-1]
        
        if ext == 'pdf':
            text, is_scanned = DocumentProcessor.extract_text_from_pdf(file_path)
            return {"text": text, "is_scanned": is_scanned, "type": "pdf"}
        elif ext in ['docx', 'doc']:
            text = DocumentProcessor.extract_text_from_docx(file_path)
            return {"text": text, "is_scanned": False, "type": "docx"}
        else:
            raise Exception(f"Unsupported file type: {ext}")