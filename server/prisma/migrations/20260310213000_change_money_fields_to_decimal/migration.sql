-- Alter money columns to exact decimal precision
ALTER TABLE "transactions"
ALTER COLUMN "amount" TYPE DECIMAL(14, 2)
USING ROUND("amount"::numeric, 2);

ALTER TABLE "budgets"
ALTER COLUMN "amount" TYPE DECIMAL(14, 2)
USING ROUND("amount"::numeric, 2);
