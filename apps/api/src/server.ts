import { Server } from "node:http";
import { env } from "./config/env";
import { app } from "./app";
import { connectDatabase, disconnectDatabase } from "./config/database";
import {
  startAdminScheduledJobs,
  stopAdminScheduledJobs,
} from "./modules/admin/admin-scheduled-jobs";

let server: Server | undefined;
let isShuttingDown = false;

export async function startServer(): Promise<void> {
  await connectDatabase();
  startAdminScheduledJobs();

  await new Promise<void>((resolve) => {
    server = app.listen(env.port, () => {
      console.log(`API server listening on port ${env.port}`);
      resolve();
    });
  });
}

export async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`Received ${signal}, shutting down`);
  stopAdminScheduledJobs();

  await new Promise<void>((resolve) => {
    if (!server) {
      resolve();
      return;
    }

    server.close(() => resolve());
  });

  await disconnectDatabase();
}

process.once("SIGINT", () => {
  void shutdown("SIGINT").then(() => process.exit(0));
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM").then(() => process.exit(0));
});

if (require.main === module) {
  void startServer().catch(async (error: unknown) => {
    console.error("Failed to start API server", error);
    await disconnectDatabase();
    process.exitCode = 1;
  });
}
