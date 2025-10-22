#!/usr/bin/env node

require('dotenv').config();
const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');

// Configure AWS
const configureAWS = () => {
  const config = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1'
  };

  AWS.config.update(config);
  return new AWS.S3();
};

// Validate environment variables
const validateConfig = () => {
  const requiredEnvVars = ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'S3_BUCKET_NAME'];
  const missing = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missing.length > 0) {
    const error = new Error('Thiếu các biến môi trường bắt buộc');
    error.missingVars = missing;
    throw error;
  }
};

// Check if file exists and get stats
const validateFile = (filePath) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File không tồn tại: ${filePath}`);
  }

  const stats = fs.statSync(filePath);
  if (!stats.isFile()) {
    throw new Error(`Đường dẫn không phải là file: ${filePath}`);
  }

  const maxSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB) || 100;
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  if (stats.size > maxSizeBytes) {
    throw new Error(`File quá lớn (${(stats.size / 1024 / 1024).toFixed(2)}MB). Giới hạn: ${maxSizeMB}MB`);
  }

  return stats;
};

// Upload single file to S3
const uploadFile = async (s3, filePath, bucketName) => {
  const fileName = path.basename(filePath);
  const fileStream = fs.createReadStream(filePath);
  const fileStats = validateFile(filePath);

  const uploadParams = {
    Bucket: bucketName,
    Key: fileName,
    Body: fileStream,
    ACL: process.env.S3_ACL || 'public-read',
    ContentType: getContentType(filePath)
  };

  // Only add ACL if explicitly set and not 'none'
  const aclSetting = process.env.S3_ACL;
  if (aclSetting && aclSetting.toLowerCase() !== 'none') {
    uploadParams.ACL = aclSetting;
  }

  console.log(`📤 Đang upload: ${fileName} (${(fileStats.size / 1024).toFixed(2)} KB)`);

  try {
    const result = await s3.upload(uploadParams).promise();

    console.log(`✅ Upload thành công: ${fileName}`);
    console.log(`🔗 URL: ${result.Location}`);

    return result;
  } catch (error) {
    // If ACL error, retry without ACL
    if (error.code === 'AccessControlListNotSupported' && uploadParams.ACL) {
      console.log(`⚠️  Bucket không hỗ trợ ACL, thử lại không có ACL...`);
      
      // Remove ACL and retry
      delete uploadParams.ACL;
      
      // Recreate file stream (previous one was consumed)
      uploadParams.Body = fs.createReadStream(filePath);
      
      const result = await s3.upload(uploadParams).promise();
      
      console.log(`✅ Upload thành công: ${fileName}`);
      console.log(`🔗 URL: ${result.Location}`);
      
      return result;
    }
    
    // Re-throw other errors
    throw error;
  }
};

// Get MIME type based on file extension
const getContentType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf',
    '.txt': 'text/plain',
    '.json': 'application/json',
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.zip': 'application/zip',
    '.mp4': 'video/mp4',
    '.mp3': 'audio/mpeg'
  };

  return mimeTypes[ext] || 'application/octet-stream';
};

// Get all files from directory recursively
const getFilesFromDirectory = (dirPath) => {
  const files = [];

  const walkDir = (currentPath) => {
    const items = fs.readdirSync(currentPath);

    for (const item of items) {
      const fullPath = path.join(currentPath, item);
      const stats = fs.statSync(fullPath);

      if (stats.isDirectory && stats.isDirectory()) {
        walkDir(fullPath);
      } else if (stats.isFile && stats.isFile()) {
        files.push(fullPath);
      }
    }
  };

  if (fs.existsSync(dirPath)) {
    const stats = fs.statSync(dirPath);
    if (stats.isDirectory && stats.isDirectory()) {
      walkDir(dirPath);
    } else {
      files.push(dirPath);
    }
  }

  return files;
};

// Main upload function
const uploadFiles = async () => {
  try {
    validateConfig();

    const s3 = configureAWS();
    const bucketName = process.env.S3_BUCKET_NAME;

    // Get file paths from command line arguments
    const fileArgs = process.argv.slice(2);

    if (fileArgs.length === 0) {
      console.error('❌ Vui lòng cung cấp đường dẫn file hoặc thư mục để upload.');
      console.error('📝 Ví dụ sử dụng:');
      console.error('   node upload.js file.jpg');
      console.error('   node upload.js file1.jpg file2.png');
      console.error('   node upload.js /path/to/directory');
      process.exit(1);
    }

    // Collect all files to upload
    let allFiles = [];
    for (const arg of fileArgs) {
      const files = getFilesFromDirectory(arg);
      allFiles = allFiles.concat(files);
    }

    if (allFiles.length === 0) {
      console.error('❌ Không tìm thấy file nào để upload.');
      process.exit(1);
    }

    console.log(`🔍 Tìm thấy ${allFiles.length} file(s) để upload`);
    console.log('=====================================');

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < allFiles.length; i++) {
      const filePath = allFiles[i];
      try {
        const result = await uploadFile(s3, filePath, bucketName);
        results.push({ file: filePath, success: true, url: result.Location });
        successCount++;
      } catch (error) {
        console.error(`❌ Upload thất bại: ${path.basename(filePath)} - ${error.message}`);
        results.push({ file: filePath, success: false, error: error.message });
        errorCount++;
      }
    }

    console.log('=====================================');
    console.log(`📊 Kết quả: ${successCount} thành công, ${errorCount} thất bại`);

    if (successCount > 0) {
      console.log('\n📋 Files đã upload thành công:');
      results.filter(r => r.success).forEach(r => {
        console.log(`   ✅ ${path.basename(r.file)} -> ${r.url}`);
      });
    }

    if (errorCount > 0) {
      console.log('\n❌ Files upload thất bại:');
      results.filter(r => !r.success).forEach(r => {
        console.log(`   ❌ ${path.basename(r.file)} - ${r.error}`);
      });
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Lỗi không mong muốn:', error.message);
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  uploadFiles();
}

module.exports = {
  configureAWS,
  validateConfig,
  validateFile,
  uploadFile,
  getContentType,
  getFilesFromDirectory,
  uploadFiles
};
