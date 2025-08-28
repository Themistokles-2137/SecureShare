import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CloudUpload, FileText, Image, File, CheckCircle, XCircle, AlertTriangle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { FileUploadResult } from "@/types";
import { cn } from "@/lib/utils";

interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'scanning' | 'completed' | 'error';
  result?: FileUploadResult;
  error?: string;
}

export default function FileUpload() {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.uploadFile(file),
    onSuccess: (result, file) => {
      setUploadingFiles(prev => 
        prev.map(f => 
          f.file === file 
            ? { ...f, status: 'completed', progress: 100, result }
            : f
        )
      );
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/files/recent'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sli/current'] });
      
      toast({
        title: "Upload Successful",
        description: `${file.name} has been uploaded and scanned successfully.`,
      });
    },
    onError: (error, file) => {
      setUploadingFiles(prev => 
        prev.map(f => 
          f.file === file 
            ? { ...f, status: 'error', error: error.message }
            : f
        )
      );
      
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      progress: 0,
      status: 'uploading' as const,
    }));
    
    setUploadingFiles(prev => [...prev, ...newFiles]);
    
    // Upload each file
    acceptedFiles.forEach(async (file, index) => {
      try {
        // Simulate upload progress
        const progressInterval = setInterval(() => {
          setUploadingFiles(prev => 
            prev.map(f => 
              f.file === file && f.progress < 70
                ? { ...f, progress: f.progress + 10 }
                : f
            )
          );
        }, 200);

        // Start actual upload
        const result = await uploadMutation.mutateAsync(file);
        
        clearInterval(progressInterval);
        
        // Update to completed status with scan results
        setUploadingFiles(prev => 
          prev.map(f => 
            f.file === file 
              ? { 
                  ...f, 
                  status: 'completed', 
                  progress: 100,
                  scanResult: result.scanResults
                }
              : f
          )
        );
        
        // Show scan result in toast
        toast({
          title: "Upload Complete",
          description: `${file.name} uploaded and scanned (${result.scanResults.scanTime}ms). Status: ${result.scanResults.status}`,
          variant: result.scanResults.status === 'malicious' ? "destructive" : "default",
        });
        
      } catch (error) {
        // Error handling is done in onError callback
      }
    });
  }, [uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/gif': ['.gif'],
    },
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return Image;
    if (file.type.includes('pdf')) return FileText;
    return File;
  };

  const getStatusIcon = (status: UploadingFile['status'], scanStatus?: string) => {
    switch (status) {
      case 'uploading':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />;
      case 'scanning':
        return <Loader2 className="h-4 w-4 animate-spin text-orange-600" />;
      case 'completed':
        if (scanStatus === 'malicious') {
          return <XCircle className="h-4 w-4 text-red-600" />;
        } else if (scanStatus === 'suspicious') {
          return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
        }
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusText = (uploadFile: UploadingFile) => {
    switch (uploadFile.status) {
      case 'uploading':
        return 'Uploading...';
      case 'scanning':
        return 'Malware scanning...';
      case 'completed':
        if (uploadFile.scanResult?.status === 'malicious') {
          return `Threat detected! (${uploadFile.scanResult.scanTime}ms scan)`;
        } else if (uploadFile.scanResult?.status === 'suspicious') {
          return `Suspicious file detected (${uploadFile.scanResult.scanTime}ms scan)`;
        } else if (uploadFile.scanResult?.status === 'clean') {
          return `Clean file (${uploadFile.scanResult.scanTime}ms scan)`;
        }
        return 'Upload complete - scan pending';
      case 'error':
        return uploadFile.error || 'Upload failed';
      default:
        return '';
    }
  };

  const clearCompleted = () => {
    setUploadingFiles(prev => prev.filter(f => f.status !== 'completed' && f.status !== 'error'));
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Secure File Upload</h3>
            <p className="text-sm text-gray-500">Upload files with automatic malware scanning and validation</p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <AlertTriangle className="h-4 w-4" />
            <span>Max size: 100MB</span>
          </div>
        </div>
        
        {/* Upload Zone */}
        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
            isDragActive
              ? "border-blue-400 bg-blue-50"
              : "border-gray-300 hover:border-blue-400 hover:bg-blue-50"
          )}
        >
          <input {...getInputProps()} />
          <div className="space-y-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
              <CloudUpload className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <p className="text-lg font-medium text-gray-900">
                {isDragActive ? "Drop files here" : "Drop files here or click to browse"}
              </p>
              <p className="text-sm text-gray-500 mt-1">Supports PDF, DOCX, JPG, PNG files</p>
            </div>
          </div>
        </div>
        
        {/* Upload Progress */}
        {uploadingFiles.length > 0 && (
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-gray-900">Upload Progress</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCompleted}
                disabled={!uploadingFiles.some(f => f.status === 'completed' || f.status === 'error')}
              >
                Clear completed
              </Button>
            </div>
            
            {uploadingFiles.map((uploadFile, index) => {
              const FileIcon = getFileIcon(uploadFile.file);
              return (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <FileIcon className="h-6 w-6 text-gray-600" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{uploadFile.file.name}</p>
                        <p className="text-xs text-gray-500">
                          {(uploadFile.file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-medium text-gray-600">
                        {getStatusText(uploadFile)}
                      </span>
                      {getStatusIcon(uploadFile.status, uploadFile.result?.scanResults?.status)}
                    </div>
                  </div>
                  
                  {(uploadFile.status === 'uploading' || uploadFile.status === 'scanning') && (
                    <div className="mb-2">
                      <Progress value={uploadFile.progress} className="h-2" />
                    </div>
                  )}
                  
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>
                      {uploadFile.status === 'scanning' && 'Malware scan in progress...'}
                      {uploadFile.status === 'completed' && uploadFile.result?.scanResults && (
                        <>
                          Scan completed in {uploadFile.result.scanResults.scanTime}ms
                          {uploadFile.result.scanResults.threats && uploadFile.result.scanResults.threats.length > 0 && (
                            <Badge variant="destructive" className="ml-2">
                              {uploadFile.result.scanResults.threats.length} threat(s) found
                            </Badge>
                          )}
                        </>
                      )}
                    </span>
                    {uploadFile.status === 'uploading' && (
                      <span>{uploadFile.progress}%</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
