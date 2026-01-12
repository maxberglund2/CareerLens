(() => {
  if (window.textExtractorActive) return;
  window.textExtractorActive = true;

  const overlay = document.createElement('div');
  overlay.id = 'text-extractor-overlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.3);
    z-index: 2147483645;
    cursor: crosshair;
  `;

  const banner = document.createElement('div');
  banner.id = 'text-extractor-banner';
  banner.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: #2563eb;
    color: white;
    padding: 16px 24px;
    border-radius: 8px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 16px;
    z-index: 2147483647;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    pointer-events: none;
  `;
  banner.textContent = 'Click on a container element to extract text. Press ESC to cancel.';

  const highlight = document.createElement('div');
  highlight.id = 'text-extractor-highlight';
  highlight.style.cssText = `
    position: absolute;
    border: 3px solid #2563eb;
    background: rgba(37, 99, 235, 0.1);
    pointer-events: none;
    z-index: 2147483646;
    display: none;
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(banner);
  document.body.appendChild(highlight);

  const onMouseMove = (e) => {
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const target = elements.find(el => 
      el.id !== 'text-extractor-overlay' && 
      el.id !== 'text-extractor-banner' && 
      el.id !== 'text-extractor-highlight'
    );
    
    if (target) {
      const rect = target.getBoundingClientRect();
      highlight.style.display = 'block';
      highlight.style.top = `${rect.top + window.scrollY}px`;
      highlight.style.left = `${rect.left + window.scrollX}px`;
      highlight.style.width = `${rect.width}px`;
      highlight.style.height = `${rect.height}px`;
    }
  };

  const extractText = (container) => {
    const texts = [];
    const seen = new Set();
    
    const paragraphs = container.querySelectorAll('p');
    paragraphs.forEach(p => {
      const text = p.innerText?.trim();
      if (text && !seen.has(text)) {
        texts.push(text);
        seen.add(text);
      }
    });
    
    if (texts.length === 0) {
      const textElements = container.querySelectorAll('article, div, span, h1, h2, h3, h4, h5, h6, li');
      textElements.forEach(el => {
        const text = el.innerText?.trim();
        if (text && text.length > 20 && !seen.has(text)) {
          texts.push(text);
          seen.add(text);
        }
      });
    }
    
    if (texts.length === 0) {
      const text = container.innerText?.trim();
      if (text) texts.push(text);
    }
    
    return texts.join('\n\n');
  };

  const showMessage = (text, isSuccess = true) => {
    const message = document.createElement('div');
    message.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: ${isSuccess ? '#10b981' : '#ef4444'};
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 16px;
      z-index: 2147483647;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    `;
    message.textContent = text;
    document.body.appendChild(message);
    
    setTimeout(() => {
      message.style.transition = 'opacity 0.3s';
      message.style.opacity = '0';
      setTimeout(() => message.remove(), 300);
    }, 3000);
  };

  const cleanup = () => {
    overlay?.remove();
    banner?.remove();
    highlight?.remove();
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown);
    window.textExtractorActive = false;
  };

  const onClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const target = elements.find(el => 
      el.id !== 'text-extractor-overlay' && 
      el.id !== 'text-extractor-banner' && 
      el.id !== 'text-extractor-highlight'
    );
    
    if (target) {
      const extractedText = extractText(target);
      
      await chrome.runtime.sendMessage({
        type: 'saveExtraction',
        text: extractedText
      });
      
      const { 
        useDefault = true,
        useCustom = false,
        customPromptText = ''
      } = await chrome.storage.local.get(['useDefault', 'useCustom', 'customPromptText']);
      
      let finalText = extractedText;
      let modeName = 'text';
      
      if (useDefault) {
        finalText = `Analyze this job posting and provide:
1. Job title in one sentence
2. Required skills (list)
3. Appreciated/preferred skills (list)
4. Required education
5. Key duties (brief keywords/phrases)

Job posting text:

{
${extractedText}
}

Please format the response clearly with sections.`;
        modeName = 'default prompt';
      } else if (useCustom && customPromptText) {
        // If custom prompt contains {text} placeholder, replace it; otherwise append
        if (customPromptText.includes('{text}')) {
          finalText = customPromptText.replace('{text}', extractedText);
        } else {
          finalText = `${customPromptText}\n\n${extractedText}`;
        }
        modeName = 'custom prompt';
      }
      
      navigator.clipboard.writeText(finalText)
        .then(() => showMessage(`✓ ${modeName} copied! (${finalText.length} chars)`))
        .catch(() => showMessage('✗ Failed to copy to clipboard', false));
    }
    
    cleanup();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') cleanup();
  };

  overlay.addEventListener('mousemove', onMouseMove);
  overlay.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown);
})();