# Changelog

## 2025-10-18 - ACL Fix & Connection Checker

### 🐛 Bug Fixes

#### Fixed: "The bucket does not allow ACLs" Error
**Nguyên nhân lỗi:**
- Bucket S3 có cấu hình "Bucket Owner Enforced" (mặc định cho bucket mới từ 2023)
- Code cũ luôn set ACL = 'public-read', gây lỗi với bucket không hỗ trợ ACL

**Giải pháp đã implement:**

1. **Auto-retry mechanism** (`upload.js`):
   - Chỉ set ACL nếu `S3_ACL` được define trong .env
   - Nếu `S3_ACL=none` hoặc không set → không thêm ACL parameter
   - Tự động catch lỗi `AccessControlListNotSupported` và retry không có ACL
   - Message: "⚠️ Bucket không hỗ trợ ACL, thử lại không có ACL..."

2. **Security improvement** (`upload.js`):
   - Xóa `console.log(config)` đang leak AWS credentials

### ✨ New Features

#### 1. AWS Connection Checker Script
**File:** `scripts/check-aws-connection.js`

**Chức năng:**
- ✅ Validate biến môi trường (.env)
- ✅ Verify AWS credentials với STS
- ✅ Kiểm tra kết nối S3 và list buckets
- ✅ Kiểm tra bucket cụ thể (region, permissions)
- ✅ **[MỚI]** Detect Bucket Ownership settings (ACL support)
- ✅ Test quyền read/write/delete
- ✅ Upload test file và cleanup

**Sử dụng:**
```bash
npm run check-aws
# hoặc
node scripts/check-aws-connection.js
```

**Output mới:**
```
⚠️  Bucket Ownership: BucketOwnerEnforced (ACLs disabled)
ℹ️   Khuyến nghị: Set S3_ACL=none trong file .env
```

#### 2. NPM Script Mới
**File:** `package.json`
```json
"check-aws": "node scripts/check-aws-connection.js"
```

### 📖 Documentation Updates

#### README.md Updates:

1. **Section mới: "✅ Kiểm tra kết nối AWS"**
   - Hướng dẫn sử dụng `npm run check-aws`
   - Output mẫu với 6 bước kiểm tra
   - Giải thích các checks

2. **Enhanced Troubleshooting**
   - Thêm section "Lỗi ACL" với 3 giải pháp
   - Khuyến nghị chạy `npm run check-aws` trước khi debug
   - Giải thích chi tiết về Bucket Ownership settings
   - Hướng dẫn fix từng loại lỗi cụ thể

3. **Cấu hình nâng cao - ACL**
   - Giải thích về S3_ACL options: `none`, `private`, `public-read`
   - Phân biệt bucket mới (2023+) vs bucket cũ
   - Khuyến nghị `S3_ACL=none` cho bucket mới

4. **Cấu trúc dự án**
   - Cập nhật tree structure với script mới

### 🧪 Testing Results

**Before fix:**
```
❌ Upload thất bại: document.json - The bucket does not allow ACLs
```

**After fix:**
```
⚠️  Bucket không hỗ trợ ACL, thử lại không có ACL...
✅ Upload thành công: document.json
🔗 URL: https://duy-setup.s3.ap-southeast-1.amazonaws.com/document.json
```

### 📋 Migration Guide

**Cho người dùng hiện tại:**

Nếu gặp lỗi ACL, thêm vào file `.env`:
```env
S3_ACL=none
```

Hoặc xóa/comment dòng `S3_ACL` nếu có.

**Workflow khuyến nghị:**
```bash
# 1. Cấu hình .env
cp .env.example .env
# Điền AWS credentials

# 2. Kiểm tra kết nối
npm run check-aws
# → Script sẽ báo nếu cần set S3_ACL=none

# 3. Upload files
node upload.js your-file.txt
```

### 🔧 Technical Details

**Files Changed:**
- `upload.js` - Fixed ACL handling, removed debug log
- `scripts/check-aws-connection.js` - Added ACL detection
- `README.md` - Enhanced documentation
- `package.json` - Added npm script
- `CHANGELOG.md` - This file

**Backward Compatibility:**
- ✅ Vẫn hỗ trợ bucket cũ có ACL enabled
- ✅ Auto-retry đảm bảo upload thành công với cả 2 loại bucket
- ✅ Không breaking changes cho existing users

### 🎯 Next Steps

Khuyến nghị cho người dùng:
1. ✅ Chạy `npm run check-aws` để verify setup
2. ✅ Set `S3_ACL=none` trong .env nếu bucket mới
3. ✅ Test upload với `node upload.js test-files/sample.txt`
4. ✅ Đọc README section "Troubleshooting" khi gặp lỗi

