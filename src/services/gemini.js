import { prisma } from './db.js';

export const mockGemini = {
    async generateScript(concept) {
        console.log(`[Gemini Nano] Retrieving memory for concept: ${concept}`);
        
        // REINFORCEMENT: Query past failures from DB to avoid them
        let pastFailures = [];
        try {
             pastFailures = await prisma.promptHistory.findMany({
                where: { success: false },
                take: 3,
                orderBy: { createdAt: 'desc' }
            });
        } catch(e) {
            // Fails gracefully if DB is not initialized yet in local test
        }

        let memoryPrompt = "";
        if (pastFailures.length > 0) {
            memoryPrompt = " Avoiding past mistakes: " + pastFailures.map(f => f.feedback).join(". ");
            console.log(`[Gemini Nano] Applying reinforcement memory: ${memoryPrompt}`);
        }

        return new Promise(resolve => {
            setTimeout(() => {
                resolve({
                    concept: concept,
                    narrativeText: `The universe expands, full of infinite possibilities...`,
                    visualPrompt: `Cinematic wide shot of a glowing nebula in deep space. 8k resolution, photorealistic.` + memoryPrompt,
                });
            }, 1000);
        });
    },

    async refinePrompt(sceneDef, critique) {
        console.log(`[Gemini Nano] Refining prompt based on Vision feedback...`);
        return new Promise(resolve => {
            setTimeout(() => {
                resolve({
                    ...sceneDef,
                    visualPrompt: sceneDef.visualPrompt + " [ADJUSTMENT: " + critique.suggestedPromptAdjustments + "]"
                });
            }, 1000);
        });
    }
};
