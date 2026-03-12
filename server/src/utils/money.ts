import { Decimal } from '@prisma/client/runtime/library';

type NumericLike = Decimal | number | string | null | undefined | { toNumber?: () => number };

export function toMoneyNumber(value: NumericLike): number {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return Number(value);

    if (typeof value === 'object' && typeof value.toNumber === 'function') {
        return value.toNumber();
    }

    return Number(value);
}
