import { PrismaClient } from '@prisma/client';

// In a real cloud environment, this will connect to the PostgreSQL/SQLite database
// Make sure to run `npm run db:push` before deploying!
export const prisma = new PrismaClient();
