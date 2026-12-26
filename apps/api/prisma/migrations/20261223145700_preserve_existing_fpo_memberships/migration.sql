-- Memberships existed before the approval workflow and were already active.
UPDATE "FPOMembership"
SET "status" = 'APPROVED'
WHERE "status" = 'PENDING';
