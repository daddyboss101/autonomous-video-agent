export const mockVeo = {
    async generateVideo(visualPrompt) {
        console.log(`[Veo Cloud API] Synthesizing video from prompt: ${visualPrompt.substring(0, 50)}...`);
        return new Promise(resolve => {
            setTimeout(() => {
                // Return a mock video URL
                resolve("https://example.com/generated_video_output.mp4"); 
            }, 2000);
        });
    }
};
