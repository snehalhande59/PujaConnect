import * as assert from 'assert';
import { SmsService } from './sms.service';

async function runTests() {
  const originalFetch = global.fetch;
  const originalWidgetId = process.env.MSG91_WIDGET_ID;
  const originalTokenAuth = process.env.MSG91_WIDGET_TOKEN_AUTH;

  try {
    process.env.MSG91_WIDGET_ID = 'test-widget-id';
    process.env.MSG91_WIDGET_TOKEN_AUTH = 'test-token-auth';

    const service = new SmsService();
    const dummyPhone = '+919999999999';
    const maskedDummy = '+919999****99';

    // 1. HTTP 400 JSON error
    global.fetch = (async () =>
      ({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: async () => JSON.stringify({ type: 'error', message: 'Invalid request', code: 400 }),
      }) as any) as typeof fetch;

    const res400 = await service.sendOtpWidget(dummyPhone, maskedDummy);
    assert.strictEqual(res400.success, false);
    assert.strictEqual(res400.error, 'Invalid request');

    // 2. Non-JSON response (502 HTML)
    global.fetch = (async () =>
      ({
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
        text: async () => '<html>Bad Gateway</html>',
      }) as any) as typeof fetch;

    const res502 = await service.sendOtpWidget(dummyPhone, maskedDummy);
    assert.strictEqual(res502.success, false);
    assert.strictEqual(res502.error, 'MSG91 Error 502: Bad Gateway');

    // 3. Network exception
    global.fetch = (async () => {
      throw new Error('ECONNRESET');
    }) as any;

    const resNet = await service.sendOtpWidget(dummyPhone, maskedDummy);
    assert.strictEqual(resNet.success, false);
    assert.strictEqual(resNet.error, 'ECONNRESET');

    console.log('ALL_SMS_DIAGNOSTIC_TESTS_PASSED');
  } finally {
    global.fetch = originalFetch;
    if (originalWidgetId === undefined) delete process.env.MSG91_WIDGET_ID;
    else process.env.MSG91_WIDGET_ID = originalWidgetId;

    if (originalTokenAuth === undefined) delete process.env.MSG91_WIDGET_TOKEN_AUTH;
    else process.env.MSG91_WIDGET_TOKEN_AUTH = originalTokenAuth;
  }
}

runTests().catch((e) => {
  console.error(e);
  process.exit(1);
});
