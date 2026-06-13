import express from 'express';
import cors from 'cors';
import { prisma } from './services/db.js';
import { workerEmitter, manualTrigger } from './autonomousWorker.js'; 

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors()); 

app.get('/', (req, res) => {
    res.json({ status: "online", message: "Veo Orchestrator Backend is running." });
});

// SSE Endpoint for Live Terminal Logs
app.get('/api/logs', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders(); 

    res.write(`data: [SYS] Connected to Agent Console stream...\n\n`);

    const logListener = (message) => {
        res.write(`data: ${message}\n\n`);
    };

    workerEmitter.on('log', logListener);

    req.on('close', () => {
        workerEmitter.off('log', logListener);
    });
});

app.get('/api/trigger', (req, res) => {
    manualTrigger();
    res.json({ status: "triggered", message: "Pipeline started." });
});

app.get('/api/history', async (req, res) => {
    try {
        const history = await prisma.promptHistory.findMany({
            orderBy: { createdAt: 'desc' },
            take: 20
        });
        res.json(history);
    } catch(e) {
        res.status(500).json({ error: "Database not initialized." });
    }
});

app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
