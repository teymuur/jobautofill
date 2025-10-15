chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
  if (request.action === "generateCoverLetter") {
    try {
      const prompt = `
        
	job description:
	${request.jobDescription}
	
	resume:
        ${request.cv}
	
	using the enclosed resume, write a very professional cover letter with no flowery or boastful language. only respond with the body of the letter formatted into paragraphs. do not add a greeting or a signature
      `;

      // --- Local Ollama API call instead of OpenAI ---
      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama3", // change to your local model name (e.g. "mistral", "phi3", etc.)
          prompt,
          stream: false, // we just want the full text at once
        }),
      });

      const data = await response.json();

      // Ollama returns { "response": "..." } — use that
      sendResponse({ success: true, text: data.response });
    } catch (error) {
      console.error("Error generating cover letter:", error);
      sendResponse({ success: false, error: error.message });
    }
  }
  return true; // keeps the message channel open for async response
});

