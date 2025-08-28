import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';

// Allowed file types and their MIME types
const ALLOWED_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/msword': ['.doc'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
};

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

// Configure multer for memory storage
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    const fileExtension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = ALLOWED_TYPES[file.mimetype as keyof typeof ALLOWED_TYPES];
    
    if (!allowedExtensions || !allowedExtensions.includes(fileExtension)) {
      return cb(new Error(`File type not allowed. Allowed types: ${Object.values(ALLOWED_TYPES).flat().join(', ')}`));
    }
    
    cb(null, true);
  },
});

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
  fileInfo?: {
    originalName: string;
    size: number;
    mimeType: string;
    extension: string;
  };
}

export function validateFile(file: Express.Multer.File): FileValidationResult {
  if (!file) {
    return { isValid: false, error: 'No file provided' };
  }

  const fileExtension = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = ALLOWED_TYPES[file.mimetype as keyof typeof ALLOWED_TYPES];

  if (!allowedExtensions || !allowedExtensions.includes(fileExtension)) {
    return {
      isValid: false,
      error: `File type not allowed. File: ${file.originalname}, MIME: ${file.mimetype}, Extension: ${fileExtension}`,
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      isValid: false,
      error: `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
    };
  }

  // Additional content validation could go here
  // For now, we'll do basic header validation for common file types
  if (!validateFileContent(file)) {
    return {
      isValid: false,
      error: 'File content does not match file type',
    };
  }

  return {
    isValid: true,
    fileInfo: {
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      extension: fileExtension,
    },
  };
}

function validateFileContent(file: Express.Multer.File): boolean {
  const buffer = file.buffer;
  
  // Check file signatures (magic numbers)
  if (file.mimetype === 'application/pdf') {
    // PDF files start with %PDF
    return buffer.subarray(0, 4).toString() === '%PDF';
  }
  
  if (file.mimetype === 'image/jpeg') {
    // JPEG files start with FF D8 FF
    return buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
  }
  
  if (file.mimetype === 'image/png') {
    // PNG files start with 89 50 4E 47
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
  }
  
  if (file.mimetype.includes('word') || file.mimetype.includes('document')) {
    // DOCX files are ZIP archives starting with PK
    return buffer[0] === 0x50 && buffer[1] === 0x4B;
  }
  
  // For other types, assume valid for now
  return true;
}

export function generateSecureFilename(originalName: string): string {
  const extension = path.extname(originalName);
  const uuid = randomUUID();
  return `${uuid}${extension}`;
}
