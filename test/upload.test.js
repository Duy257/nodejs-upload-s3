const fs = require('fs');
const path = require('path');
const AWS = require('aws-sdk');
const {
  configureAWS,
  validateConfig,
  validateFile,
  uploadFile,
  getContentType,
  getFilesFromDirectory
} = require('../upload.js');

// Mock AWS SDK
jest.mock('aws-sdk');

describe('Upload S3 Tests', () => {
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Mock process.env
    process.env.AWS_ACCESS_KEY_ID = 'test-key';
    process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';
    process.env.AWS_REGION = 'us-east-1';
    process.env.S3_BUCKET_NAME = 'test-bucket';
    process.env.MAX_FILE_SIZE_MB = '10';

    // Mock fs methods
    jest.spyOn(fs, 'existsSync').mockReturnValue(true);
    jest.spyOn(fs, 'statSync').mockReturnValue({
      isFile: () => true,
      size: 1024
    });
    jest.spyOn(fs, 'createReadStream').mockReturnValue({
      pipe: jest.fn(),
      on: jest.fn()
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('configureAWS', () => {
    test('should configure AWS with correct credentials', () => {
      const s3 = configureAWS();
      expect(AWS.config.update).toHaveBeenCalledWith({
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret',
        region: 'us-east-1'
      });
      expect(s3).toBeInstanceOf(AWS.S3);
    });

    test('should use default region when not specified', () => {
      delete process.env.AWS_REGION;
      configureAWS();
      expect(AWS.config.update).toHaveBeenCalledWith({
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret',
        region: 'us-east-1'
      });
    });
  });

describe('validateConfig', () => {
    let exitSpy;

    beforeEach(() => {
      exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    });

    afterEach(() => {
      exitSpy.mockRestore();
    });

    test('should pass validation with all required env vars', () => {
      expect(() => validateConfig()).not.toThrow();
      expect(exitSpy).not.toHaveBeenCalled();
    });

    test('should fail validation when AWS_ACCESS_KEY_ID is missing', () => {
      delete process.env.AWS_ACCESS_KEY_ID;
      expect(() => validateConfig()).toThrow('Thiếu các biến môi trường bắt buộc');
    });

    test('should fail validation when AWS_SECRET_ACCESS_KEY is missing', () => {
      delete process.env.AWS_SECRET_ACCESS_KEY;
      expect(() => validateConfig()).toThrow('Thiếu các biến môi trường bắt buộc');
    });

    test('should fail validation when S3_BUCKET_NAME is missing', () => {
      delete process.env.S3_BUCKET_NAME;
      expect(() => validateConfig()).toThrow('Thiếu các biến môi trường bắt buộc');
    });
  });

  describe('validateFile', () => {
    test('should validate existing file successfully', () => {
      const mockStats = { isFile: () => true, size: 1024 };
      fs.statSync.mockReturnValue(mockStats);

      const result = validateFile('/path/to/test.txt');
      expect(result).toEqual(mockStats);
    });

    test('should throw error for non-existent file', () => {
      fs.existsSync.mockReturnValue(false);

      expect(() => validateFile('/path/to/nonexistent.txt')).toThrow('File không tồn tại');
    });

    test('should throw error for directory', () => {
      const mockStats = { isFile: () => false, size: 1024 };
      fs.statSync.mockReturnValue(mockStats);

      expect(() => validateFile('/path/to/directory')).toThrow('Đường dẫn không phải là file');
    });

    test('should throw error for file larger than limit', () => {
      const mockStats = { isFile: () => true, size: 20 * 1024 * 1024 }; // 20MB
      fs.statSync.mockReturnValue(mockStats);

      expect(() => validateFile('/path/to/large-file.txt')).toThrow('File quá lớn (20.00MB). Giới hạn: 10MB');
    });
  });

  describe('getContentType', () => {
    test('should return correct MIME type for common extensions', () => {
      expect(getContentType('test.jpg')).toBe('image/jpeg');
      expect(getContentType('test.png')).toBe('image/png');
      expect(getContentType('test.pdf')).toBe('application/pdf');
      expect(getContentType('test.txt')).toBe('text/plain');
      expect(getContentType('test.js')).toBe('application/javascript');
      expect(getContentType('test.mp4')).toBe('video/mp4');
    });

    test('should return default MIME type for unknown extensions', () => {
      expect(getContentType('test.unknown')).toBe('application/octet-stream');
    });

    test('should handle uppercase extensions', () => {
      expect(getContentType('test.JPG')).toBe('image/jpeg');
    });
  });

  describe('getFilesFromDirectory', () => {
    beforeEach(() => {
      jest.spyOn(fs, 'readdirSync').mockReturnValue(['file1.txt', 'file2.jpg']);
    });

    test('should return files from a single directory', () => {
      // Mock directory stats
      const mockDirStats = { isFile: () => false, isDirectory: () => true };
      const mockFile1Stats = { isFile: () => true, isDirectory: () => false };
      const mockFile2Stats = { isFile: () => true, isDirectory: () => false };

      fs.statSync.mockImplementation((path) => {
        if (path === '/path/to/dir') return mockDirStats;
        if (path.includes('file1.txt')) return mockFile1Stats;
        if (path.includes('file2.jpg')) return mockFile2Stats;
        return mockFile1Stats; // fallback
      });

      const files = getFilesFromDirectory('/path/to/dir');
      expect(files).toEqual([
        path.join('/path/to/dir', 'file1.txt'),
        path.join('/path/to/dir', 'file2.jpg')
      ]);
    });

    test('should return single file when path is a file', () => {
      const mockStats = { isFile: () => true, isDirectory: () => false };
      fs.statSync.mockReturnValue(mockStats);

      const files = getFilesFromDirectory('/path/to/file.txt');
      expect(files).toEqual(['/path/to/file.txt']);
    });

    test('should handle non-existent paths', () => {
      fs.existsSync.mockReturnValue(false);

      const files = getFilesFromDirectory('/non/existent/path');
      expect(files).toEqual([]);
    });
  });

  describe('uploadFile', () => {
    let mockS3;
    let mockUpload;

    beforeEach(() => {
      mockUpload = jest.fn().mockResolvedValue({
        Location: 'https://test-bucket.s3.amazonaws.com/test-file.txt',
        ETag: '"test-etag"'
      });

      mockS3 = {
        upload: jest.fn().mockReturnValue({
          promise: mockUpload
        })
      };

      fs.createReadStream.mockReturnValue('mock-stream');
    });

    test('should upload file successfully', async () => {
      fs.statSync.mockReturnValue({
        isFile: () => true,
        size: 1024
      });

      const result = await uploadFile(mockS3, '/path/to/test.txt', 'test-bucket');

      expect(mockS3.upload).toHaveBeenCalledWith({
        Bucket: 'test-bucket',
        Key: 'test.txt',
        Body: 'mock-stream',
        ACL: 'public-read',
        ContentType: 'text/plain'
      });

      expect(result.Location).toBe('https://test-bucket.s3.amazonaws.com/test-file.txt');
    });

    test('should use custom ACL from environment', async () => {
      process.env.S3_ACL = 'private';

      fs.statSync.mockReturnValue({
        isFile: () => true,
        size: 1024
      });

      await uploadFile(mockS3, '/path/to/test.txt', 'test-bucket');

      expect(mockS3.upload).toHaveBeenCalledWith(
        expect.objectContaining({
          ACL: 'private'
        })
      );
    });

    test('should throw error when file validation fails', async () => {
      fs.existsSync.mockReturnValue(false);

      await expect(uploadFile(mockS3, '/path/to/nonexistent.txt', 'test-bucket'))
        .rejects.toThrow('File không tồn tại');
    });

    test('should handle AWS upload errors', async () => {
      mockUpload.mockRejectedValue(new Error('AWS upload failed'));

      fs.statSync.mockReturnValue({
        isFile: () => true,
        size: 1024
      });

      await expect(uploadFile(mockS3, '/path/to/test.txt', 'test-bucket'))
        .rejects.toThrow('AWS upload failed');
    });
  });
});
