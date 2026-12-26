import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupData() {
  try {
    console.log('🧹 Starting cleanup process...\n');

    // Delete all audit logs
    console.log('📋 Deleting audit logs...');
    const deletedAuditLogs = await prisma.auditLog.deleteMany({});
    console.log(`✅ Deleted ${deletedAuditLogs.count} audit log entries\n`);

    // Get all users except SUPER_ADMIN
    console.log('👥 Finding non-admin users...');
    const usersToDelete = await prisma.user.findMany({
      where: {
        role: {
          not: 'SUPER_ADMIN'
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    console.log(`Found ${usersToDelete.length} non-admin users to delete:\n`);
    usersToDelete.forEach(user => {
      console.log(`  - ${user.name} (${user.email}) - Role: ${user.role}`);
    });

    if (usersToDelete.length > 0) {
      console.log('\n🗑️  Deleting related data for non-admin users...');

      // Delete in proper order to handle foreign key constraints
      const userIds = usersToDelete.map(u => u.id);
      
      // 1. Delete storage bookings
      const deletedBookings = await prisma.storageBooking.deleteMany({
        where: {
          OR: [
            { farmerId: { in: userIds } },
            { facility: { owner: { userId: { in: userIds } } } }
          ]
        }
      });
      console.log(`  ✓ Deleted ${deletedBookings.count} storage bookings`);

      // 2. Delete lots
      const deletedLots = await prisma.produceLot.deleteMany({
        where: {
          farmerId: { in: userIds }
        }
      });
      console.log(`  ✓ Deleted ${deletedLots.count} lots`);

      // 3. Delete storage facilities
      const deletedFacilities = await prisma.storageFacility.deleteMany({
        where: {
          ownerId: { in: userIds }
        }
      });
      console.log(`  ✓ Deleted ${deletedFacilities.count} storage facilities`);

      // 4. Delete refresh sessions
      const deletedSessions = await prisma.refreshSession.deleteMany({
        where: {
          userId: { in: userIds }
        }
      });
      console.log(`  ✓ Deleted ${deletedSessions.count} refresh sessions`);

      // 5. Delete notifications
      const deletedNotifications = await prisma.notification.deleteMany({
        where: {
          userId: { in: userIds }
        }
      });
      console.log(`  ✓ Deleted ${deletedNotifications.count} notifications`);

      // 6. Delete notification preferences
      const deletedPreferences = await prisma.notificationPreference.deleteMany({
        where: {
          userId: { in: userIds }
        }
      });
      console.log(`  ✓ Deleted ${deletedPreferences.count} notification preferences`);

      // 7. Delete users
      const deletedUsers = await prisma.user.deleteMany({
        where: {
          role: {
            not: 'SUPER_ADMIN'
          }
        }
      });
      console.log(`  ✓ Deleted ${deletedUsers.count} users\n`);
    }

    // Show remaining users (should only be SUPER_ADMIN)
    console.log('👤 Remaining users in database:');
    const remainingUsers = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true
      }
    });

    if (remainingUsers.length === 0) {
      console.log('  ⚠️  No users remaining! (This should not happen)');
    } else {
      remainingUsers.forEach(user => {
        console.log(`  ✅ ${user.name} (${user.email}) - Role: ${user.role} - Status: ${user.status}`);
      });
    }

    console.log('\n✨ Cleanup completed successfully!');
  } catch (error) {
    console.error('\n❌ Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

cleanupData()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
