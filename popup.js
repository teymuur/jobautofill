document.getElementById("fill").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      // trigger content script fill
      window.dispatchEvent(new Event('job-autofill-trigger'));
      // and also send a message
      chrome.runtime.sendMessage({ type: "FILL_PAGE" }, (resp) => {
        // nothing here
      });
    }
  });

  // Also send message to content script to do filling (works in most cases)
  chrome.tabs.sendMessage(tab.id, { type: "FILL_PAGE" }, (resp) => {
    const st = document.getElementById("status");
    if (resp && resp.filled !== undefined) {
      st.innerText = `Filled ~${resp.filled} fields.`;
    } else {
      st.innerText = "Tried to fill page (check form fields).";
    }
  });
});

document.getElementById("options").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

document.getElementById("genCL").addEventListener("click", async () => {
  // open generator page in a new tab (we'll reuse options page for generator UI)
  chrome.runtime.openOptionsPage();
  // hint: Options page contains generator UI
});

