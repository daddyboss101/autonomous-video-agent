import express from 'express';
import { prisma } from './services/db.js';
import './autonomousWorker.js'; // Imports and starts the cron job

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.json({
        status: "online",
        message: "Autonomous Video Creation Engine is running in the background."
    });
});

// API endpoint to monitor the reinforcement database
app.get('/api/history', async (req, res) => {
    try {
        const history = await prisma.promptHistory.findMany({
            orderBy: { createdAt: 'desc' },
            take: 10
        });
        res.json(history);
    } catch(e) {
        res.status(500).json({ error: "Database not initialized. Did you run `npm run db:push`?" });
    }
});

app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
