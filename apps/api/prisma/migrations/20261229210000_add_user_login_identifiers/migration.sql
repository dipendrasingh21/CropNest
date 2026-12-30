CREATE SEQUENCE "user_login_id_seq" AS BIGINT START WITH 1 INCREMENT BY 1 MINVALUE 1;

ALTER TABLE "User"
ADD COLUMN "username" TEXT,
ADD COLUMN "loginId" TEXT;

WITH numbered_users AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, "id" ASC) AS login_number
  FROM "User"
)
UPDATE "User" AS user_record
SET "loginId" = 'CN-' || TO_CHAR(numbered_users.login_number::numeric, 'FM000000')
FROM numbered_users
WHERE user_record."id" = numbered_users."id";

ALTER SEQUENCE "user_login_id_seq" OWNED BY "User"."loginId";

SELECT setval(
  '"user_login_id_seq"',
  GREATEST(COUNT(*), 1),
  COUNT(*) > 0
)
FROM "User";

ALTER TABLE "User"
ALTER COLUMN "loginId"
SET DEFAULT ('CN-' || TO_CHAR(nextval('"user_login_id_seq"'::regclass)::numeric, 'FM000000'));

ALTER TABLE "User"
ALTER COLUMN "loginId" SET NOT NULL;

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_loginId_key" ON "User"("loginId");
