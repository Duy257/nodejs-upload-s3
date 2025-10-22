#!/usr/bin/env node

require('dotenv').config();
const AWS = require('aws-sdk');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  step: (msg) => console.log(`${colors.cyan}🔍 ${msg}${colors.reset}`)
};

// Check AWS Connection
async function checkAWSConnection() {
  console.log('\n═══════════════════════════════════════════════════════');
  console.log('🔌 AWS S3 Connection Checker');
  console.log('═══════════════════════════════════════════════════════\n');

  // Step 1: Check environment variables
  log.step('Bước 1: Kiểm tra biến môi trường...');
  const requiredVars = {
    'AWS_ACCESS_KEY_ID': process.env.AWS_ACCESS_KEY_ID,
    'AWS_SECRET_ACCESS_KEY': process.env.AWS_SECRET_ACCESS_KEY,
    'AWS_REGION': process.env.AWS_REGION || 'us-east-1',
    'S3_BUCKET_NAME': process.env.S3_BUCKET_NAME
  };

  let hasError = false;
  for (const [key, value] of Object.entries(requiredVars)) {
    if (!value && key !== 'AWS_REGION') {
      log.error(`${key} không được cấu hình`);
      hasError = true;
    } else {
      const displayValue = key.includes('SECRET') 
        ? '***' + value.slice(-4) 
        : key.includes('KEY_ID')
        ? value.slice(0, 8) + '***'
        : value;
      log.success(`${key}: ${displayValue}`);
    }
  }

  if (hasError) {
    log.error('Thiếu biến môi trường bắt buộc. Vui lòng cấu hình file .env');
    console.log('\nHướng dẫn:');
    console.log('1. Sao chép: cp .env.example .env');
    console.log('2. Điền thông tin AWS vào file .env');
    process.exit(1);
  }

  console.log('');

  // Step 2: Configure AWS SDK
  log.step('Bước 2: Cấu hình AWS SDK...');
  try {
    AWS.config.update({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1'
    });
    log.success('AWS SDK đã được cấu hình');
  } catch (error) {
    log.error(`Lỗi cấu hình AWS SDK: ${error.message}`);
    process.exit(1);
  }

  console.log('');

  // Step 3: Test AWS STS (Security Token Service) - verify credentials
  log.step('Bước 3: Xác thực AWS credentials...');
  const sts = new AWS.STS();
  
  try {
    const identity = await sts.getCallerIdentity().promise();
    log.success('Credentials hợp lệ!');
    log.info(`Account ID: ${identity.Account}`);
    log.info(`User ARN: ${identity.Arn}`);
    log.info(`User ID: ${identity.UserId}`);
  } catch (error) {
    log.error(`Credentials không hợp lệ: ${error.message}`);
    log.warning('Vui lòng kiểm tra lại AWS_ACCESS_KEY_ID và AWS_SECRET_ACCESS_KEY');
    process.exit(1);
  }

  console.log('');

  // Step 4: Test S3 connection - list buckets
  log.step('Bước 4: Kiểm tra kết nối S3...');
  const s3 = new AWS.S3();

  try {
    const buckets = await s3.listBuckets().promise();
    log.success(`Kết nối S3 thành công! Tìm thấy ${buckets.Buckets.length} bucket(s)`);
    
    if (buckets.Buckets.length > 0) {
      console.log('\n  📦 Danh sách buckets:');
      buckets.Buckets.forEach((bucket, index) => {
        console.log(`     ${index + 1}. ${bucket.Name} (Created: ${bucket.CreationDate.toISOString().split('T')[0]})`);
      });
    }
  } catch (error) {
    log.error(`Không thể kết nối S3: ${error.message}`);
    log.warning('Kiểm tra IAM user có quyền S3 access');
    process.exit(1);
  }

  console.log('');

  // Step 5: Check specific bucket
  const bucketName = process.env.S3_BUCKET_NAME;
  log.step(`Bước 5: Kiểm tra bucket "${bucketName}"...`);

  try {
    // Check if bucket exists and accessible
    await s3.headBucket({ Bucket: bucketName }).promise();
    log.success(`Bucket "${bucketName}" tồn tại và có thể truy cập`);

    // Get bucket location
    try {
      const location = await s3.getBucketLocation({ Bucket: bucketName }).promise();
      const region = location.LocationConstraint || 'us-east-1';
      log.info(`Region: ${region}`);
    } catch (err) {
      log.warning('Không thể lấy thông tin region (có thể thiếu quyền)');
    }

    // Try to list objects (test read permission)
    try {
      const objects = await s3.listObjectsV2({ 
        Bucket: bucketName,
        MaxKeys: 5 
      }).promise();
      log.success(`✓ Read permission: OK`);
      log.info(`  Bucket có ${objects.KeyCount} object(s) (showing max 5)`);
      
      if (objects.Contents && objects.Contents.length > 0) {
        console.log('\n  📄 Một số files trong bucket:');
        objects.Contents.forEach((obj, index) => {
          const size = (obj.Size / 1024).toFixed(2);
          console.log(`     ${index + 1}. ${obj.Key} (${size} KB)`);
        });
      }
    } catch (err) {
      log.warning(`✗ Read permission: ${err.message}`);
    }

    // Try to get bucket ACL (test ACL permission)
    try {
      await s3.getBucketAcl({ Bucket: bucketName }).promise();
      log.success('✓ ACL permission: OK');
    } catch (err) {
      log.warning('✗ ACL permission: Limited');
    }

    // Check Object Ownership (ACL support)
    try {
      const ownership = await s3.getBucketOwnershipControls({ Bucket: bucketName }).promise();
      const rule = ownership.OwnershipControls.Rules[0].ObjectOwnership;
      
      if (rule === 'BucketOwnerEnforced') {
        log.warning('⚠️  Bucket Ownership: BucketOwnerEnforced (ACLs disabled)');
        log.info('  Khuyến nghị: Set S3_ACL=none trong file .env');
      } else {
        log.success(`✓ Bucket Ownership: ${rule} (ACLs enabled)`);
      }
    } catch (err) {
      if (err.code === 'OwnershipControlsNotFoundError') {
        log.info('ℹ️  Bucket Ownership: Không có cấu hình (ACLs enabled mặc định)');
      } else {
        log.warning('⚠️  Không thể kiểm tra Bucket Ownership settings');
      }
    }

  } catch (error) {
    if (error.code === 'NotFound') {
      log.error(`Bucket "${bucketName}" không tồn tại`);
      log.info('Vui lòng tạo bucket hoặc kiểm tra lại tên bucket trong .env');
    } else if (error.code === 'Forbidden') {
      log.error(`Không có quyền truy cập bucket "${bucketName}"`);
      log.info('Kiểm tra IAM user có quyền truy cập bucket này');
    } else {
      log.error(`Lỗi: ${error.message}`);
    }
    process.exit(1);
  }

  console.log('');

  // Step 6: Test upload permission (optional)
  log.step('Bước 6: Kiểm tra quyền upload...');
  
  const testFileName = `test-connection-${Date.now()}.txt`;
  const testContent = 'This is a test file created by AWS connection checker.';

  try {
    // Try to upload a small test file
    await s3.putObject({
      Bucket: bucketName,
      Key: testFileName,
      Body: testContent,
      ContentType: 'text/plain'
    }).promise();
    
    log.success('✓ Write/Upload permission: OK');
    log.info(`  Test file uploaded: ${testFileName}`);

    // Try to delete the test file (cleanup)
    try {
      await s3.deleteObject({
        Bucket: bucketName,
        Key: testFileName
      }).promise();
      log.success('✓ Delete permission: OK');
      log.info('  Test file đã được xóa (cleanup)');
    } catch (err) {
      log.warning('✗ Delete permission: Limited');
      log.warning(`  Test file "${testFileName}" vẫn còn trong bucket`);
    }

  } catch (error) {
    log.warning(`✗ Write permission: ${error.message}`);
    log.info('Có thể thiếu quyền upload. Script vẫn có thể hoạt động với read-only access.');
  }

  console.log('');

  // Summary
  console.log('═══════════════════════════════════════════════════════');
  log.success('✨ Tất cả kiểm tra đã hoàn thành!');
  console.log('═══════════════════════════════════════════════════════');
  console.log('');
  log.success('AWS S3 đã được cấu hình đúng và sẵn sàng sử dụng! 🚀');
  console.log('');
  console.log('📝 Bước tiếp theo:');
  console.log('   node upload.js <file-path>     - Upload file');
  console.log('   node upload.js <directory>     - Upload thư mục');
  console.log('   npm test                       - Chạy unit tests');
  console.log('');
}

// Run the checker
if (require.main === module) {
  checkAWSConnection().catch(error => {
    console.log('');
    log.error(`Lỗi không mong muốn: ${error.message}`);
    if (error.stack) {
      console.log('\nStack trace:');
      console.log(error.stack);
    }
    process.exit(1);
  });
}

module.exports = { checkAWSConnection };

