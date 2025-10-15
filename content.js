// content_script.js
// Runs in the page context. Listens for fill requests via DOM events.
// Also automatically attempts to fill when the user clicks "Fill page" in the popup.

(() => {
  // Simple heuristics mapping common input names to cv fields
  const FIELD_MAP = {
    "first_name": ["first", "firstname", "givenname", "given-name"],
    "last_name": ["last", "lastname", "surname", "family-name"],
    "email": ["email", "emailaddress", "e-mail"],
    "phone": ["phone", "phone_number", "telephone", "tel"],
    "address": ["address", "streetaddress", "address1", "street-address"],
    "city": ["city", "locality"],
    "postcode": ["zip", "postal", "postcode", "postal-code"],
    "country": ["country", "countryname"],
    "linkedin": ["linkedin", "linkedin_url", "linkedinprofile"],
    "website": ["website", "url", "portfolio"],
    "education": ["education", "degree"],
    "summary": ["summary", "about", "aboutme", "bio", "description"],
    "skills": ["skills", "skillset"],
    "experience": ["experience", "workexperience", "work_history"]
  };

  function findMatchingInputs() {
    // Return array of inputs/selects/textareas on page
    return Array.from(document.querySelectorAll("input, textarea, select"));
  }

  function normalize(s) {
    return (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function fieldMatches(fieldKey, element) {
    const attrs = [
      element.name,
      element.id,
      element.placeholder,
      element.getAttribute && element.getAttribute("aria-label"),
      labelTextFor(element)
    ].filter(Boolean);
    for (const attr of attrs) {
      const n = normalize(attr);
      for (const candidate of FIELD_MAP[fieldKey]) {
        if (n.includes(candidate)) return true;
      }
    }
    return false;
  }

  function labelTextFor(el) {
    // try to find a label element
    let lab = null;
    if (el.labels && el.labels.length) {
      lab = Array.from(el.labels).map(l => l.innerText).join(" ");
    } else {
      // fallback: look for preceding label
      const id = el.id;
      if (id) {
        const l = document.querySelector(`label[for="${id}"]`);
        if (l) lab = l.innerText;
      }
    }
    return lab || "";
  }

  // Flatten CV fields into strings (handles arrays)
  function getValue(cv, key) {
    if (!cv) return "";
    const v = cv[key];
    if (!v) return "";
    if (Array.isArray(v)) return v.join("\n");
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  }

  async function fillFromCV(cv) {
    if (!cv) {
      console.warn("No CV data available to fill.");
      return { filled: 0 };
    }
    const inputs = findMatchingInputs();
    let filled = 0;

    // For each mapping key, try to find matching element(s)
    for (const key of Object.keys(FIELD_MAP)) {
      const value = getValue(cv, key);
      if (!value) continue;

      // Try to find best element
      for (const el of inputs) {
        if (fieldMatches(key, el)) {
          // Try to fill: respect select / checkbox / radio differently
          try {
            if (el.tagName.toLowerCase() === "select") {
              // try to match option by text or value
              const options = Array.from(el.options);
              const match = options.find(o => o.text.toLowerCase().includes(value.toLowerCase()) || (o.value && value.toLowerCase().includes(o.value.toLowerCase())));
              if (match) el.value = match.value;
              else el.value = value;
              el.dispatchEvent(new Event('change', { bubbles: true }));
            } else if (el.type === "checkbox" || el.type === "radio") {
              // set if value matches
              if (value && (value === el.value || value.toLowerCase().includes(el.value.toLowerCase()))) {
                el.checked = true;
                el.dispatchEvent(new Event('change', { bubbles: true }));
              }
            } else {
              el.focus();
              el.value = value;
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            }
            filled++;
            break; // move to next fieldKey
          } catch (e) {
            console.warn("Error filling element", e);
          }
        }
      }
    }

    // Fallback: if there's a big textarea (cover letter / about), fill with profile summary
    const bigTextareas = inputs.filter(el => el.tagName.toLowerCase() === "textarea" && el.value.length < 20 && (el.rows >= 6 || (el.clientHeight && el.clientHeight > 120)));
    if (bigTextareas.length && cv.summary) {
      bigTextareas[0].value = getValue(cv, "summary");
      bigTextareas[0].dispatchEvent(new Event('input', { bubbles: true }));
      bigTextareas[0].dispatchEvent(new Event('change', { bubbles: true }));
      filled++;
    }

    return { filled };
  }

  // message listener for direct commands
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === "FILL_PAGE") {
      // request CV from background
      chrome.runtime.sendMessage({ type: "GET_CV" }, (resp) => {
        const cv = resp && resp.cv;
        fillFromCV(cv).then(result => sendResponse(result));
      });
      return true;
    }
  });

  // expose a DOM event for fallback: dispatch a CustomEvent to trigger fill
  window.addEventListener("job-autofill-fill", async () => {
    chrome.runtime.sendMessage({ type: "GET_CV" }, (resp) => {
      const cv = resp && resp.cv;
      fillFromCV(cv);
    });
  });

})();

