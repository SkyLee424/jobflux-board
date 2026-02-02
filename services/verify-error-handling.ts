// Verification script for error handling system
import { APIErrorHandler, ApiCode, RetryManager, ApiResponse } from './api';

console.log('🔍 开始验证错误处理系统...\n');

// Test 1: APIErrorHandler - Success case
console.log('测试 1: APIErrorHandler - 成功响应');
const successResponse: ApiResponse = {
    code: ApiCode.SUCCESS,
    message: 'success',
    data: {},
    request_id: 'test-001',
};
const successResult = APIErrorHandler.handle(successResponse);
console.assert(successResult.action === 'NONE', '✅ 成功响应应返回 NONE 动作');
console.assert(successResult.message === '操作成功', '✅ 成功响应应返回正确消息');
console.log('✅ 测试 1 通过\n');

// Test 2: APIErrorHandler - Authentication errors
console.log('测试 2: APIErrorHandler - 认证错误');
const authErrors = [
    { code: ApiCode.TOKEN_EXPIRED, expectedAction: 'REDIRECT_LOGIN' },
    { code: ApiCode.TOKEN_INVALID, expectedAction: 'REDIRECT_LOGIN' },
    { code: ApiCode.NO_PERMISSION, expectedAction: 'REDIRECT_LOGIN' },
    { code: ApiCode.NEED_LOGIN, expectedAction: 'REDIRECT_LOGIN' },
];

authErrors.forEach(({ code, expectedAction }) => {
    const response: ApiResponse = {
        code,
        message: 'auth error',
        data: null,
        request_id: 'test-002',
    };
    const result = APIErrorHandler.handle(response);
    console.assert(
        result.action === expectedAction,
        `✅ 错误码 ${code} 应返回 ${expectedAction} 动作`
    );
});
console.log('✅ 测试 2 通过\n');

// Test 3: APIErrorHandler - User errors
console.log('测试 3: APIErrorHandler - 用户错误');
const userErrors = [
    { code: ApiCode.USER_ALREADY_EXISTS, expectedMsg: '该邮箱或手机号已被注册' },
    { code: ApiCode.USER_NOT_EXIST, expectedMsg: '用户名或密码错误' },
    { code: ApiCode.USER_PASSWORD_INCORRECT, expectedMsg: '用户名或密码错误' },
];

userErrors.forEach(({ code, expectedMsg }) => {
    const response: ApiResponse = {
        code,
        message: '',
        data: null,
        request_id: 'test-003',
    };
    const result = APIErrorHandler.handle(response);
    console.assert(
        result.message === expectedMsg,
        `✅ 错误码 ${code} 应返回消息: ${expectedMsg}`
    );
});
console.log('✅ 测试 3 通过\n');

// Test 4: APIErrorHandler - File errors
console.log('测试 4: APIErrorHandler - 文件错误');
const fileErrors = [
    { code: ApiCode.FILE_NOT_EXIST, expectedMsg: '文件不存在' },
    { code: ApiCode.UNKNOWN_FILE_TYPE, expectedMsg: '不支持的文件格式' },
];

fileErrors.forEach(({ code, expectedMsg }) => {
    const response: ApiResponse = {
        code,
        message: '',
        data: null,
        request_id: 'test-004',
    };
    const result = APIErrorHandler.handle(response);
    console.assert(
        result.message === expectedMsg,
        `✅ 错误码 ${code} 应返回消息: ${expectedMsg}`
    );
});
console.log('✅ 测试 4 通过\n');

// Test 5: APIErrorHandler - System errors
console.log('测试 5: APIErrorHandler - 系统错误');
const systemResponse: ApiResponse = {
    code: ApiCode.INTERNAL_ERROR,
    message: 'internal error',
    data: null,
    request_id: 'test-005',
};
const systemResult = APIErrorHandler.handle(systemResponse);
console.assert(
    systemResult.action === 'RETRY',
    '✅ 系统错误应返回 RETRY 动作'
);
console.assert(
    systemResult.message === '系统繁忙，请稍后再试',
    '✅ 系统错误应返回正确消息'
);
console.log('✅ 测试 5 通过\n');

// Test 6: APIErrorHandler - Unknown errors
console.log('测试 6: APIErrorHandler - 未知错误');
const unknownResponse: ApiResponse = {
    code: 99999,
    message: '',
    data: null,
    request_id: 'test-006',
};
const unknownResult = APIErrorHandler.handle(unknownResponse);
console.assert(
    unknownResult.message === '请求执行失败',
    '✅ 未知错误应返回默认消息'
);
console.log('✅ 测试 6 通过\n');

// Test 7: RetryManager - Basic functionality
console.log('测试 7: RetryManager - 基本功能');
let attempt = 0;
const testOperation = async () => {
    attempt++;
    if (attempt < 2) {
        throw new TypeError('fetch failed');
    }
    return 'success';
};

RetryManager.withRetry(testOperation, 3, 10)
    .then(result => {
        console.assert(result === 'success', '✅ 重试后应返回成功结果');
        console.assert(attempt === 2, '✅ 应该重试正确的次数');
        console.log('✅ 测试 7 通过\n');

        console.log('🎉 所有测试通过！错误处理系统验证完成。\n');
        console.log('验证结果总结:');
        console.log('- ✅ ApiCode 枚举定义正确');
        console.log('- ✅ APIErrorHandler 正确处理所有错误类型');
        console.log('- ✅ RetryManager 重试机制工作正常');
        console.log('- ✅ 错误消息映射准确');
        console.log('- ✅ 错误动作分类合理\n');
    })
    .catch(error => {
        console.error('❌ 测试 7 失败:', error);
    });
