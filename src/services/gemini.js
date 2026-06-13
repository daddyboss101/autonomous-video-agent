import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from './db.js';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "mock_key");

export const geminiService = {
    async generateScript(concept, logEmit) {
        logEmit(`[Gemini Nano] Analyzing concept: "${concept}"`);
        
        let pastFailures = [];
        try {
             pastFailures = await prisma.promptHistory.findMany({
                where: { success: false, concept: concept },
                take: 2,
                orderBy: { createdAt: 'desc' }
            });
        } catch(e) {}

        let memoryPrompt = "";
        if (pastFailures.length > 0) {
            memoryPrompt = " Avoid past mistakes: " + pastFailures.map(f => f.feedback).join(" ");
            logEmit(`[Gemini Nano] Applying reinforcement memory from past iterations.`);
        }

        const prompt = `You are an AI Video Director. Create a short script and a visual prompt for Google Veo based on the concept: "${concept}". ${memoryPrompt}\nRespond ONLY in JSON format: { "narrativeText": "voiceover script", "visualPrompt": "highly detailed visual description for video generation" }`;

        if (!process.env.GEMINI_API_KEY) {
             // Fallback to mock if no key
             logEmit(`[WARN] No GEMINI_API_KEY found. Falling back to simulation.`);
             return new Promise(resolve => setTimeout(() => resolve({
                 narrativeText: "Simulated voiceover for " + concept,
                 visualPrompt: "Simulated prompt for " + concept + memoryPrompt
             }), 2000));
        }

        try {
            logEmit(`[Gemini Nano] Requesting generation from Google AI API...`);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro-latest" });
            const result = await model.generateContent(prompt);
            const responseText = result.response.text().replace(/```json/g, '').replace(/```/g, '');
            return JSON.parse(responseText);
        } catch(e) {
            logEmit(`[ERROR] Gemini API Failed: ${e.message}`);
            throw e;
        }
    },

    async refinePrompt(sceneDef, critique, logEmit) {
        logEmit(`[Gemini Nano] Refining prompt based on Vision QA feedback...`);
        const prompt = `You are an AI Video Director. Your previous visual prompt: "${sceneDef.visualPrompt}" failed QA.\nFeedback: ${critique.qualitativeFeedback}\nAdjustments needed: ${critique.suggestedPromptAdjustments}\nRespond ONLY with the revised visual prompt string.`;

        if (!process.env.GEMINI_API_KEY) {
             return new Promise(resolve => setTimeout(() => resolve({
                 ...sceneDef,
                 visualPrompt: sceneDef.visualPrompt + " [ADJUSTED]"
             }), 2000));
        }

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro-latest" });
            const result = await model.generateContent(prompt);
            return {
                ...sceneDef,
                visualPrompt: result.response.text().trim()
            };
        } catch(e) {
            logEmit(`[ERROR] Gemini API Failed: ${e.message}`);
            throw e;
        }
    }
};
