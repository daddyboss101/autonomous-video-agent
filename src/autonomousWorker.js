import cron from 'node-cron';
import { EventEmitter } from 'events';
import { prisma } from './services/db.js';
import { geminiService } from './services/gemini.js';
import { veoService } from './services/veo.js';
import { visionService } from './services/vision.js';

export const workerEmitter = new EventEmitter();

function logEmit(message) {
    console.log(message);
    workerEmitter.emit('log', message);
}

const CONCEPTS = [
    "A cyberpunk city in the rain, neon reflections",
    "A deep sea exploration vehicle finding an ancient glowing ruin",
    "A cinematic timelapse of a desert blooming with alien flora",
    "A medieval castle siege at dawn, fog rolling in"
];

async function runAutonomousPipeline() {
    logEmit("------------------------------------------------");
    logEmit("[WORKER] Initiating Autonomous Generation Cycle...");
    
    const concept = CONCEPTS[Math.floor(Math.random() * CONCEPTS.length)];
    
    try {
        let sceneDef = await geminiService.generateScript(concept, logEmit);
        let videoPassed = false;
        let attemptNumber = 1;

        while (!videoPassed) {
            logEmit(`[WORKER] Generation Attempt ${attemptNumber}...`);
            const videoUrl = await veoService.generateVideo(sceneDef.visualPrompt, logEmit);
            const critique = await visionService.critiqueVideo(sceneDef, videoUrl, attemptNumber, logEmit);

            try {
                await prisma.promptHistory.create({
                    data: {
                        concept: concept,
                        script: sceneDef.narrativeText,
                        veoPrompt: sceneDef.visualPrompt,
                        success: critique.passed,
                        overallScore: critique.overallScore,
                        adherenceScore: critique.metrics.adherenceScore,
                        visualScore: critique.metrics.visualScore,
                        feedback: critique.qualitativeFeedback
                    }
                });
                logEmit(`[DB] Logged generation data for self-reinforcement.`);
            } catch(e) {}

            if (critique.passed) {
                logEmit("[WORKER] Video passed QA! Assembly complete.");
                workerEmitter.emit('pipeline_complete', { videoUrl, script: sceneDef.narrativeText, concept });
                videoPassed = true;
            } else {
                logEmit("[WORKER] Video failed QA. Feeding back into Director...");
                sceneDef = await geminiService.refinePrompt(sceneDef, critique, logEmit);
                attemptNumber++;
            }
        }
        logEmit("[WORKER] Cycle finished successfully.");
    } catch (error) {
        logEmit(`[WORKER ERROR] ${error.message}`);
    }
}

cron.schedule('*/5 * * * *', () => {
    runAutonomousPipeline();
});

logEmit("[SYS] Autonomous Cloud Worker Initialized.");
logEmit("[SYS] Node-cron scheduled to run continuously.");

export const manualTrigger = () => runAutonomousPipeline();
