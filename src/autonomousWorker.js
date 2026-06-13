import cron from 'node-cron';
import { prisma } from './services/db.js';
import { mockGemini } from './services/gemini.js';
import { mockVeo } from './services/veo.js';
import { mockVision } from './services/vision.js';

// List of random concepts for the autonomous agent to draw from
const CONCEPTS = [
    "A cyberpunk city in the rain",
    "A deep sea exploration vehicle finding an ancient ruin",
    "A cinematic timelapse of a desert blooming",
    "A medieval castle siege at dawn"
];

async function runAutonomousPipeline() {
    console.log("------------------------------------------------");
    console.log("[WORKER] Initiating Autonomous Generation Cycle...");
    
    // 1. Pick a random concept
    const concept = CONCEPTS[Math.floor(Math.random() * CONCEPTS.length)];
    
    try {
        let sceneDef = await mockGemini.generateScript(concept);
        let videoPassed = false;
        let attemptNumber = 1;

        while (!videoPassed) {
            console.log(`[WORKER] Attempt ${attemptNumber}...`);
            const videoUrl = await mockVeo.generateVideo(sceneDef.visualPrompt);
            const critique = await mockVision.critiqueVideo(sceneDef, videoUrl, attemptNumber);

            // SAVE TO REINFORCEMENT DATABASE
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
                console.log(`[DB] Logged generation data for self-reinforcement.`);
            } catch(e) {
                // Fails gracefully in local context without running Prisma
            }

            if (critique.passed) {
                console.log("[WORKER] Video passed QA! Assembly complete.");
                videoPassed = true;
            } else {
                console.log("[WORKER] Video failed QA. Feeding back into Director...");
                sceneDef = await mockGemini.refinePrompt(sceneDef, critique);
                attemptNumber++;
            }
        }
        console.log("[WORKER] Cycle finished successfully.");
    } catch (error) {
        console.error("[WORKER ERROR]", error);
    }
}

// Schedule the cron job to run every hour
cron.schedule('0 * * * *', () => {
    runAutonomousPipeline();
});

console.log("Autonomous Cloud Worker Initialized.");
console.log("In production, this runs every hour via node-cron.");
runAutonomousPipeline(); // Run once on startup for demonstration
