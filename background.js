chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.type === 'saveExtraction') {
    const { history = [] } = await chrome.storage.local.get('history');
    const { 
      promptMode = false, 
      useCustomPrompt = false,
      customPromptText = ''
    } = await chrome.storage.local.get(['promptMode', 'useCustomPrompt', 'customPromptText']);
    
    let textToSave = message.text;
    
    if (promptMode) {
      if (useCustomPrompt && customPromptText) {
        textToSave = customPromptText.replace('{text}', message.text);
      } else {
        textToSave = `Analyze this job posting and provide:
1. Job title in one sentence
2. Required skills (list)
3. Appreciated/preferred skills (list)
4. Required education
5. Key duties (brief keywords/phrases)

Job posting text:

{
${message.text}
}

Please format the response clearly with sections.`;
      }
    }
    
    history.unshift({
      text: textToSave,
      timestamp: Date.now()
    });
    
    await chrome.storage.local.set({ history: history.slice(0, 10) });
  }
});