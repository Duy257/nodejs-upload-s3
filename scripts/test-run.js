#!/usr/bin/env node

require('dotenv').config();
const { uploadFiles } = require('../upload.js');

// Simple test runner for integration testing
const runIntegrationTests = async () => {
  console.log('🚀 Chạy Integration Tests\n');

  const testScenarios = [
    {
      name: 'Test upload với file không tồn tại',
      args: ['/non/existent/file.txt'],
      expectedToFail: true,
      description: 'Kiểm tra error handling khi file không tồn tại'
    },
    {
      name: 'Test upload với file rỗng',
      args: [],
      expectedToFail: true,
      description: 'Kiểm tra khi không truyền file arguments'
    },
    {
      name: 'Test môi trường không có AWS config (thiếu AWS_ACCESS_KEY_ID)',
      envBackup: {
        AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
        AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
        S3_BUCKET_NAME: process.env.S3_BUCKET_NAME
      },
      envOverride: {
        AWS_ACCESS_KEY_ID: undefined,
        AWS_SECRET_ACCESS_KEY: 'test',
        S3_BUCKET_NAME: 'test'
      },
      args: ['test-files/sample.txt'],
      expectedToFail: true,
      description: 'Kiểm tra validation môi trường AWS'
    },
    {
      name: 'Test môi trường không có AWS config (thiếu S3_BUCKET_NAME)',
      envOverride: {
        AWS_ACCESS_KEY_ID: 'test',
        AWS_SECRET_ACCESS_KEY: 'test',
        S3_BUCKET_NAME: undefined
      },
      args: ['test-files/sample.txt'],
      expectedToFail: true,
      description: 'Kiểm tra validation bucket name'
    }
  ];

  let passed = 0;
  let failed = 0;

  for (let i = 0; i < testScenarios.length; i++) {
    const scenario = testScenarios[i];
    console.log(`\n${i + 1}. ${scenario.name}`);
    console.log(`   ${scenario.description}`);

    // Backup current env
    const originalEnv = { ...process.env };

    try {
      // Override environment if specified
      if (scenario.envOverride) {
        Object.keys(scenario.envOverride).forEach(key => {
          if (scenario.envOverride[key] === undefined) {
            delete process.env[key];
          } else {
            process.env[key] = scenario.envOverride[key];
          }
        });
      }

      // Override command line arguments
      const originalArgs = process.argv;
      process.argv = ['node', 'upload.js', ...scenario.args];

      let testPassed = false;

      try {
        // This would normally exit the process, so we wrap in try-catch
        await uploadFiles();
        testPassed = !scenario.expectedToFail;
      } catch (error) {
        if (scenario.expectedToFail) {
          testPassed = true;
          console.log(`   ✅ Đúng như mong đợi - Error: ${error.message}`);
        } else {
          console.log(`   ❌ Không mong đợi error: ${error.message}`);
        }
      }

      if (testPassed) {
        console.log(`   ✅ PASSED`);
        passed++;
      } else {
        console.log(`   ❌ FAILED`);
        failed++;
      }

    } catch (error) {
      if (scenario.expectedToFail) {
        console.log(`   ✅ PASSED - Error: ${error.message}`);
        passed++;
      } else {
        console.log(`   ❌ FAILED - Unexpected error: ${error.message}`);
        failed++;
      }
    } finally {
      // Restore environment and arguments
      process.argv = originalArgs;
      Object.assign(process.env, originalEnv);
    }
  }

  console.log(`\n📊 Kết quả Integration Tests:`);
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   📈 Tỷ lệ thành công: ${((passed / (passed + failed)) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.log('\n💡 Lưu ý: Một số tests fail như mong đợi do thiếu AWS credentials thực tế.');
    console.log('   Để test upload thực tế, hãy cấu hình .env với thông tin AWS hợp lệ.');
  }

  return failed === 0;
};

// Manual test functions
const runManualTests = () => {
  console.log('🔍 Các Test Cases Manual:');
  console.log('1. Test upload single file:');
  console.log('   node upload.js test-files/sample.txt');
  console.log('');
  console.log('2. Test upload multiple files:');
  console.log('   node upload.js test-files/sample.txt test-files/test.json');
  console.log('');
  console.log('3. Test upload directory:');
  console.log('   node upload.js test-files/');
  console.log('');
  console.log('4. Test with invalid file:');
  console.log('   node upload.js nonexistent.txt');
  console.log('');
  console.log('5. Test without arguments:');
  console.log('   node upload.js');
  console.log('');
  console.log('🔧 Để chạy tests thực tế, cấu hình .env với AWS credentials hợp lệ.');
};

// Main
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.includes('--manual')) {
    runManualTests();
  } else {
    runIntegrationTests().then(success => {
      process.exit(success ? 0 : 1);
    });
  }
}

module.exports = {
  runIntegrationTests,
  runManualTests
};
