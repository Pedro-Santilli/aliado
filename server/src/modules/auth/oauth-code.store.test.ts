import test from 'node:test';
import assert from 'node:assert/strict';
import { clearOAuthCodes, consumeOAuthCode, createOAuthCode } from './oauth-code.store';

test.afterEach(() => {
    clearOAuthCodes();
});

test('creates and consumes oauth code only once', () => {
    const code = createOAuthCode({ userId: 'user-1' });
    const payload = consumeOAuthCode(code);
    const secondUse = consumeOAuthCode(code);

    assert.deepEqual(payload, { userId: 'user-1' });
    assert.equal(secondUse, null);
});
