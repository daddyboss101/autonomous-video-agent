export const mockVision = {
    async critiqueVideo(sceneDef, videoUrl, attemptNumber) {
        console.log(`[Vision QA Agent] Evaluating generated frames against prompt requirements...`);
        return new Promise(resolve => {
            setTimeout(() => {
                if (attemptNumber === 1) {
                    resolve({
                        passed: false,
                        overallScore: 0.65,
                        metrics: { adherenceScore: 0.6, visualScore: 0.7 },
                        qualitativeFeedback: "The scene lacks dynamic depth and requested lighting elements.",
                        suggestedPromptAdjustments: "Add volumetric lighting and emphasize deep rich colors."
                    });
                } else {
                    resolve({
                        passed: true,
                        overallScore: 0.92,
                        metrics: { adherenceScore: 0.95, visualScore: 0.9 },
                        qualitativeFeedback: "Excellent composition. All required elements are present.",
                    });
                }
            }, 1500);
        });
    }
};
