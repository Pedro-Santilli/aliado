import { afterEach, describe, expect, it } from 'vitest';
import { clearOAuthCodes, consumeOAuthCode, createOAuthCode } from './oauth-code.store';

describe('OAuth code store', () => {
    afterEach(async () => {
        await clearOAuthCodes();
    });

    it('creates and consumes OAuth code only once', async () => {
        const code = await createOAuthCode({ userId: 'user-1' });
        const payload = await consumeOAuthCode(code);
        const secondUse = await consumeOAuthCode(code);

        expect(payload).toEqual({ userId: 'user-1' });
        expect(secondUse).toBeNull();
    });
});
