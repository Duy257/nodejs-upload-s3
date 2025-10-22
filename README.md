# Upload S3 - Node.js Script Upload File lên AWS S3

Một script Node.js đơn giản để upload file lên AWS S3 với cấu hình .env, hỗ trợ upload single file, multiple files và cả thư mục.

## ✨ Tính năng

- 🚀 Upload single hoặc multiple files
- 📁 Hỗ trợ upload toàn bộ thư mục (recursive)
- 🔒 Cấu hình bảo mật với file .env
- 📊 Progress reporting với emoji UI
- 🛡️ Error handling tốt
- 🎯 Support nhiều loại file với MIME type tự động
- 🧪 Test coverage đầy đủ với Jest
- 📝 Documents chi tiết

## 📦 Cài đặt

```bash
# Clone hoặc download project
git clone <repository-url>
cd upload-s3

# Cài đặt dependencies
npm install
```

## ⚙️ Cấu hình

1. **Sao chép file mẫu:**
```bash
cp .env.example .env
```

2. **Điền thông tin AWS vào file .env:**
```env
# AWS Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key_here
AWS_SECRET_ACCESS_KEY=your_aws_secret_key_here
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name

# Optional Configuration (có thể giữ mặc định)
UPLOAD_TIMEOUT=30000
MAX_FILE_SIZE_MB=100
S3_ACL=public-read
```

## 🔑 Lấy AWS Credentials

1. Truy cập [AWS Console](https://console.aws.amazon.com/)
2. Tạo IAM User với quyền S3FullAccess
3. Tạo Access Key và Secret Key
4. Điền vào file .env

## ✅ Kiểm tra kết nối AWS

Sau khi cấu hình .env, chạy script kiểm tra kết nối:

```bash
npm run check-aws
# hoặc
node scripts/check-aws-connection.js
```

Script sẽ kiểm tra:
- ✅ Validation biến môi trường
- ✅ AWS credentials hợp lệ
- ✅ Kết nối tới S3
- ✅ Bucket tồn tại và có thể truy cập
- ✅ Quyền read/write/delete
- ✅ List files trong bucket

**Output mẫu:**
```
═══════════════════════════════════════════════════════
🔌 AWS S3 Connection Checker
═══════════════════════════════════════════════════════

🔍 Bước 1: Kiểm tra biến môi trường...
✅ AWS_ACCESS_KEY_ID: AKIAIOSFODNN7EXAMPLE***
✅ AWS_SECRET_ACCESS_KEY: ***KEY4
✅ AWS_REGION: us-east-1
✅ S3_BUCKET_NAME: my-upload-bucket

🔍 Bước 2: Cấu hình AWS SDK...
✅ AWS SDK đã được cấu hình

🔍 Bước 3: Xác thực AWS credentials...
✅ Credentials hợp lệ!
ℹ️  Account ID: 123456789012
ℹ️  User ARN: arn:aws:iam::123456789012:user/upload-user
ℹ️  User ID: AIDAI23EXAMPLE

🔍 Bước 4: Kiểm tra kết nối S3...
✅ Kết nối S3 thành công! Tìm thấy 3 bucket(s)

  📦 Danh sách buckets:
     1. my-upload-bucket (Created: 2024-01-15)
     2. backup-bucket (Created: 2024-02-20)
     3. test-bucket (Created: 2024-03-10)

🔍 Bước 5: Kiểm tra bucket "my-upload-bucket"...
✅ Bucket "my-upload-bucket" tồn tại và có thể truy cập
ℹ️  Region: us-east-1
✅ ✓ Read permission: OK
ℹ️    Bucket có 12 object(s) (showing max 5)

  📄 Một số files trong bucket:
     1. document.pdf (256.50 KB)
     2. image.jpg (1024.32 KB)
     3. data.json (15.20 KB)

✅ ✓ ACL permission: OK

🔍 Bước 6: Kiểm tra quyền upload...
✅ ✓ Write/Upload permission: OK
ℹ️    Test file uploaded: test-connection-1234567890.txt
✅ ✓ Delete permission: OK
ℹ️    Test file đã được xóa (cleanup)

═══════════════════════════════════════════════════════
✅ ✨ Tất cả kiểm tra đã hoàn thành!
═══════════════════════════════════════════════════════

✅ AWS S3 đã được cấu hình đúng và sẵn sàng sử dụng! 🚀
```

## 🚀 Sử dụng

### Upload single file:
```bash
node upload.js path/to/your/file.jpg
```

### Upload multiple files:
```bash
node upload.js file1.jpg file2.png document.pdf
```

### Upload toàn bộ thư mục:
```bash
node upload.js /path/to/your/folder/
```

### Upload multiple folders:
```bash
node upload.js folder1/ folder2/
```

## 📋 Ví dụ sử dụng

```bash
# Ví dụ với test files có sẵn
node upload.js test-files/sample.txt
node upload.js test-files/

# Hoặc với thư mục files mới tạo
node upload.js files/image-sample.jpg
node upload.js files/  # Upload tất cả files trong thư mục files

# Output mẫu:
# 🔍 Tìm thấy 6 file(s) để upload
# =====================================
# 📤 Đang upload: image-sample.jpg (0.32 KB)
# ✅ Upload thành công: image-sample.jpg
# 🔗 URL: https://your-bucket.s3.amazonaws.com/image-sample.jpg
# 📤 Đang upload: document.json (0.25 KB)
# ✅ Upload thành công: document.json
# 🔗 URL: https://your-bucket.s3.amazonaws.com/document.json
# 📤 Đang upload: readme-sample.txt (0.15 KB)
# ✅ Upload thành công: readme-sample.txt
# 🔗 URL: https://your-bucket.s3.amazonaws.com/readme-sample.txt
# 📤 Đang upload: video-sample.mp4 (0.28 KB)
# ✅ Upload thành công: video-sample.mp4
# 🔗 URL: https://your-bucket.s3.amazonaws.com/video-sample.mp4
# 📤 Đang upload: subdir/nested-file.txt (0.15 KB)
# ✅ Upload thành công: nested-file.txt
# 🔗 URL: https://your-bucket.s3.amazonaws.com/nested-file.txt
# =====================================
# 📊 Kết quả: 5 thành công, 0 thất bại
#
# 📋 Files đã upload thành công:
#    ✅ image-sample.jpg -> https://your-bucket.s3.amazonaws.com/image-sample.jpg
#    ✅ document.json -> https://your-bucket.s3.amazonaws.com/document.json
#    ✅ readme-sample.txt -> https://your-bucket.s3.amazonaws.com/readme-sample.txt
#    ✅ video-sample.mp4 -> https://your-bucket.s3.amazonaws.com/video-sample.mp4
#    ✅ nested-file.txt -> https://your-bucket.s3.amazonaws.com/nested-file.txt
```

## 🧪 Testing

Dự án có 3 loại test: **Unit Tests**, **Integration Tests**, và **Manual Tests**.

### 📋 Setup Testing Environment

1. **Cài đặt dependencies:**
```bash
npm install
```

2. **Không cần AWS credentials thực tế** để chạy unit tests và integration tests (sử dụng mocks).

### 🔬 Unit Tests (Jest)

Unit tests kiểm tra từng function riêng lẻ với mocks.

**Chạy tất cả unit tests:**
```bash
npm test
```

**Chạy tests ở watch mode (tự động re-run khi có thay đổi):**
```bash
npm run test:watch
```

**Test coverage report:**
```bash
npm run test:coverage
```

**Output mẫu:**
```
 PASS  test/upload.test.js
  Upload S3 Tests
    configureAWS
      ✓ should configure AWS with correct credentials (5ms)
      ✓ should use default region when not specified (2ms)
    validateConfig
      ✓ should pass validation with all required env vars (1ms)
      ✓ should fail validation when AWS_ACCESS_KEY_ID is missing (2ms)
      ✓ should fail validation when AWS_SECRET_ACCESS_KEY is missing (1ms)
      ✓ should fail validation when S3_BUCKET_NAME is missing (1ms)
    validateFile
      ✓ should validate existing file successfully (1ms)
      ✓ should throw error for non-existent file (1ms)
      ✓ should throw error for directory (1ms)
      ✓ should throw error for file larger than limit (2ms)
    getContentType
      ✓ should return correct MIME type for common extensions (1ms)
      ✓ should return default MIME type for unknown extensions (1ms)
      ✓ should handle uppercase extensions (1ms)
    getFilesFromDirectory
      ✓ should return files from a single directory (2ms)
      ✓ should return single file when path is a file (1ms)
      ✓ should handle non-existent paths (1ms)
    uploadFile
      ✓ should upload file successfully (3ms)
      ✓ should use custom ACL from environment (2ms)
      ✓ should throw error when file validation fails (1ms)
      ✓ should handle AWS upload errors (2ms)

Tests:        20 passed, 20 total
Test Suites:  1 passed, 1 total
Time:         2.5s
```

**Các test cases bao gồm:**
- ✅ AWS configuration
- ✅ Environment validation
- ✅ File validation (exists, size, type)
- ✅ Content type detection
- ✅ Directory traversal
- ✅ Upload functionality
- ✅ Error handling

### 🔗 Integration Tests

Integration tests kiểm tra các tình huống thực tế end-to-end.

**Chạy integration tests:**
```bash
node scripts/test-run.js
```

**Output mẫu:**
```
🚀 Chạy Integration Tests

1. Test upload với file không tồn tại
   Kiểm tra error handling khi file không tồn tại
   ✅ Đúng như mong đợi - Error: File không tồn tại: /non/existent/file.txt
   ✅ PASSED

2. Test upload với file rỗng
   Kiểm tra khi không truyền file arguments
   ✅ Đúng như mong đợi - Error: Vui lòng cung cấp đường dẫn file
   ✅ PASSED

3. Test môi trường không có AWS config (thiếu AWS_ACCESS_KEY_ID)
   Kiểm tra validation môi trường AWS
   ✅ Đúng như mong đợi - Error: Thiếu các biến môi trường bắt buộc
   ✅ PASSED

4. Test môi trường không có AWS config (thiếu S3_BUCKET_NAME)
   Kiểm tra validation bucket name
   ✅ Đúng như mong đợi - Error: Thiếu các biến môi trường bắt buộc
   ✅ PASSED

📊 Kết quả Integration Tests:
   ✅ Passed: 4
   ❌ Failed: 0
   📈 Tỷ lệ thành công: 100.0%
```

**Các test scenarios:**
- ✅ File không tồn tại
- ✅ Không có arguments
- ✅ Thiếu AWS credentials
- ✅ Thiếu bucket name

### 📝 Manual Tests

Xem danh sách các test cases manual:

```bash
node scripts/test-run.js --manual
```

**Output:**
```
🔍 Các Test Cases Manual:
1. Test upload single file:
   node upload.js test-files/sample.txt

2. Test upload multiple files:
   node upload.js test-files/sample.txt test-files/test.json

3. Test upload directory:
   node upload.js test-files/

4. Test with invalid file:
   node upload.js nonexistent.txt

5. Test without arguments:
   node upload.js
```

### 🎯 Test với AWS Credentials Thực Tế

Nếu muốn test upload thực tế lên S3:

1. **Cấu hình file .env:**
```env
AWS_ACCESS_KEY_ID=your_real_key
AWS_SECRET_ACCESS_KEY=your_real_secret
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-test-bucket
```

2. **Chạy manual tests:**
```bash
# Test với file mẫu
node upload.js test-files/sample.txt

# Test với thư mục
node upload.js test-files/
```

### 📊 Test Coverage

Xem báo cáo coverage chi tiết:

```bash
npm run test:coverage
```

Coverage report sẽ được tạo trong thư mục `coverage/`:
- `coverage/lcov-report/index.html` - Xem trong browser
- `coverage/lcov.info` - Format LCOV
- `coverage/coverage-final.json` - Format JSON

**Mục tiêu coverage:**
- ✅ Statements: > 90%
- ✅ Branches: > 85%
- ✅ Functions: > 90%
- ✅ Lines: > 90%

### 🔍 Debug Tests

**Chạy test cho một test case cụ thể:**
```bash
npm test -- -t "should upload file successfully"
```

**Xem console.log trong tests:**
```bash
npm test -- --verbose
```

**Chạy tests với debug mode:**
```bash
node --inspect-brk node_modules/.bin/jest --runInBand
```

## 📁 Cấu trúc dự án

```
upload-s3/
├── .env                        # Cấu hình AWS (tạo từ .env.example)
├── .env.example               # Mẫu cấu hình
├── package.json               # Dependencies và scripts
├── upload.js                  # Script chính upload files
├── README.md                  # Documentation này
├── test/                      # Unit tests
│   └── upload.test.js        # Jest unit tests
├── scripts/                   # Utility scripts
│   ├── test-run.js           # Integration test runner
│   └── check-aws-connection.js  # AWS connection checker
├── test-files/                # Files mẫu để test
│   ├── sample.txt
│   └── test.json
└── files/                     # Thư mục mẫu với các file types
    ├── image-sample.jpg
    ├── document.json
    ├── readme-sample.txt
    ├── video-sample.mp4
    └── subdir/
        └── nested-file.txt
```

## 🔧 Cấu hình nâng cao

### Giới hạn kích thước file:
```env
MAX_FILE_SIZE_MB=50  # Giới hạn 50MB mỗi file
```

### Quyền truy cập file (ACL):
```env
S3_ACL=none          # Không set ACL (khuyến nghị cho bucket mới)
S3_ACL=private       # private - chỉ owner truy cập
S3_ACL=public-read   # public - mọi người có thể xem
```

**Lưu ý quan trọng về ACL:**
- 🆕 **Bucket mới** (từ 2023): AWS mặc định tắt ACL (Bucket Owner Enforced). Dùng `S3_ACL=none`
- 📜 **Bucket cũ**: Có thể vẫn hỗ trợ ACL. Có thể dùng `public-read` hoặc `private`
- 🔍 Chạy `npm run check-aws` để kiểm tra bucket của bạn có hỗ trợ ACL không

### Timeout upload:
```env
UPLOAD_TIMEOUT=60000  # Timeout 60 giây
```

## 🤝 MIME Types được hỗ trợ

Script tự động detect MIME type cho các file:
- Images: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- Documents: `.pdf`, `.txt`, `.json`, `.html`, `.css`, `.js`
- Media: `.mp4`, `.mp3`
- Archives: `.zip`
- Khác: `application/octet-stream`

## 🚨 Xử lý lỗi

Script xử lý các lỗi phổ biến:

- **Missing AWS credentials**: Kiểm tra file .env
- **Invalid file path**: File không tồn tại
- **File too large**: Vượt quá giới hạn MAX_FILE_SIZE_MB
- **AWS permissions**: Bucket không tồn tại hoặc thiếu quyền
- **Network issues**: Timeout hoặc connection failed

## 🛠️ Troubleshooting

### 🔍 Bước đầu tiên: Chạy AWS Connection Checker

Khi gặp bất kỳ vấn đề nào, hãy chạy script kiểm tra kết nối trước:

```bash
npm run check-aws
```

Script này sẽ chẩn đoán vấn đề và đưa ra gợi ý cụ thể.

---

### Lỗi "Thiếu các biến môi trường bắt buộc"
- ✅ Kiểm tra file .env đã được tạo chưa
- ✅ Đảm bảo điền đầy đủ AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET_NAME
- ✅ Chạy `npm run check-aws` để verify cấu hình

### Lỗi "Credentials không hợp lệ"
- ✅ Kiểm tra AWS_ACCESS_KEY_ID và AWS_SECRET_ACCESS_KEY có đúng không
- ✅ Đảm bảo không có khoảng trắng thừa trong .env
- ✅ Thử tạo credentials mới từ AWS Console
- ✅ Chạy `npm run check-aws` để xem thông tin chi tiết

### Lỗi "File không tồn tại"
- ✅ Kiểm tra đường dẫn file/folder có chính xác không
- ✅ Sử dụng absolute path hoặc relative path từ thư mục hiện tại
- ✅ Kiểm tra quyền đọc file trên hệ thống

### Lỗi AWS permissions
- ✅ Kiểm tra IAM user có quyền S3FullAccess
- ✅ Kiểm tra bucket name có tồn tại và đúng region
- ✅ Chạy `npm run check-aws` để xem chi tiết permissions
- ✅ Đảm bảo IAM user có các quyền:
  - `s3:PutObject` (upload)
  - `s3:GetObject` (read)
  - `s3:ListBucket` (list files)
  - `s3:DeleteObject` (delete - optional)

### Lỗi "Bucket không tồn tại"
- ✅ Chạy `npm run check-aws` để xem danh sách buckets available
- ✅ Kiểm tra tên bucket trong .env có chính xác không (case-sensitive)
- ✅ Đảm bảo bucket ở cùng region với AWS_REGION trong .env
- ✅ Tạo bucket mới nếu cần từ AWS Console

### Lỗi timeout
- ✅ Tăng UPLOAD_TIMEOUT trong .env (ví dụ: 60000 cho 60 giây)
- ✅ Kiểm tra kết nối internet
- ✅ Thử upload file nhỏ hơn để test
- ✅ Kiểm tra firewall/proxy có block kết nối AWS không

### Lỗi "The bucket does not allow ACLs" hoặc "AccessControlListNotSupported"
- 🔑 **Nguyên nhân**: Bucket có cấu hình "Bucket Owner Enforced" (tắt ACL)
- ✅ **Giải pháp 1 (Khuyến nghị)**: Set `S3_ACL=none` trong file .env
- ✅ **Giải pháp 2**: Xóa hoặc comment dòng `S3_ACL` trong .env
- ✅ **Giải pháp 3**: Thay đổi bucket settings trong AWS Console:
  - Vào S3 Console > Bucket > Permissions > Object Ownership
  - Chọn "ACLs enabled" nếu cần dùng ACL
- ℹ️  Script đã được cập nhật để tự động retry không có ACL khi gặp lỗi này

### Lỗi "Request throttled"
- ⚠️  AWS đang giới hạn request rate
- ✅ Giảm số lượng file upload cùng lúc
- ✅ Thêm delay giữa các uploads
- ✅ Kiểm tra AWS Service Quotas

### Debug mode
Nếu vẫn gặp vấn đề, bật debug để xem chi tiết:

```bash
# Xem log chi tiết
NODE_DEBUG=aws-sdk node upload.js your-file.txt

# Hoặc với AWS SDK debug
AWS_SDK_LOAD_CONFIG=1 node upload.js your-file.txt
```

## 📜 License

MIT

## 🤝 Contributing

Hoan nghênh mọi đóng góp! Hãy tạo issue hoặc pull request.

## 📞 Liên hệ

Nếu có vấn đề gì, vui lòng tạo issue trên GitHub.
