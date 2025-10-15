// options.js
document.addEventListener("DOMContentLoaded", loadData);
document.getElementById("save").addEventListener("click", saveData);
document.getElementById("export").addEventListener("click", exportData);
document.getElementById("gen-template").addEventListener("click", generateTemplate);
document.getElementById("gen-openai").addEventListener("click", generateWithOpenAI);

function loadData() {
  chrome.storage.local.get(["cvData"], (res) => {
    const cv = res.cvData || {};
    if (cv && typeof cv === "object") {
      document.getElementById("first").value = cv.first_name || "";
      document.getElementById("last").value = cv.last_name || "";
      document.getElementById("email").value = cv.email || "";
      document.getElementById("phone").value = cv.phone || "";
      document.getElementById("summary").value = cv.summary || "";
      document.getElementById("linkedin").value = cv.linkedin || "";
      document.getElementById("skills").value = (cv.skills && cv.skills.join(", ")) || "";
      document.getElementById("experience").value = (cv.experience && cv.experience.join("\n")) || "";
      document.getElementById("cvjson").value = JSON.stringify(cv, null, 2);
    }
  });
}

function collectFromFields() {
  const cv = {
    first_name: document.getElementById("first").value.trim(),
    last_name: document.getElementById("last").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    linkedin: document.getElementById("linkedin").value.trim(),
    summary: document.getElementById("summary").value.trim(),
    skills: document.getElementById("skills").value.split(",").map(s => s.trim()).filter(Boolean),
    experience: document.getElementById("experience").value.split("\n").map(s => s.trim()).filter(Boolean)
  };
  return cv;
}

function saveData() {
  const jsonArea = document.getElementById("cvjson").value.trim();
  let cv;
  if (jsonArea) {
    try {
      cv = JSON.parse(jsonArea);
    } catch (e) {
      // fallback to fields
      if (!confirm("Invalid JSON. Save the form fields instead?")) return;
      cv = collectFromFields();
    }
  } else {
    cv = collectFromFields();
  }

  chrome.runtime.sendMessage({ type: "SAVE_CV", cv }, (resp) => {
    alert("Saved profile.");
    document.getElementById("cvjson").value = JSON.stringify(cv, null, 2);
  });
}

function exportData() {
  chrome.storage.local.get(["cvData"], (res) => {
    const cv = res.cvData || {};
    const blob = new Blob([JSON.stringify(cv, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "cv.json";
    a.click();
    URL.revokeObjectURL(url);
  });
}

function generateTemplate() {
  chrome.storage.local.get(["cvData"], (res) => {
    const cv = res.cvData || collectFromFields();
    const job = {
      title: document.getElementById("jobtitle").value.trim(),
      company: document.getElementById("company").value.trim(),
      desc: document.getElementById("jobdesc").value.trim()
    };
    const letter = makeTemplateLetter(cv, job);
    document.getElementById("coverout").value = letter;
  });
}

function makeTemplateLetter(cv, job) {
  const name = `${cv.first_name || ""} ${cv.last_name || ""}`.trim();
  const intro = `Dear Hiring Team at ${job.company || "the company"},\n\n` +
    `I am writing to apply for the ${job.title || "position"} at ${job.company || "your organisation"}. ` +
    `With ${cv.skills && cv.skills.length ? cv.skills.slice(0,3).join(", ") + " among other skills" : "a strong technical background"} and experience such as ${cv.experience && cv.experience[0] ? cv.experience[0] : "relevant roles"}, I believe I can add immediate value to your team.\n\n`;

  const body1 = job.desc
    ? `From the job description you provided, I understand you need: ${summarizeJD(job.desc)}. My background maps well: ${cv.summary || "I bring experience in relevant projects and a practical, problem-solving approach."}\n\n`
    : `My background includes ${cv.summary || "solid experience in the relevant domains"}, and I have applied my skills in projects and roles that align with this position.\n\n`;

  const body2 = `Some highlights from my background:\n` +
    (cv.experience && cv.experience.length ? `- ${cv.experience.slice(0,3).join("\n- ")}\n` : "") +
    (cv.skills && cv.skills.length ? `- Skills: ${cv.skills.join(", ")}\n\n` : "\n");

  const closing = `I’d welcome the chance to discuss how I can contribute to ${job.company || "your team"}. Thank you for considering my application.\n\nSincerely,\n${name}\n${cv.email || ""}${cv.phone ? " | " + cv.phone : ""}\n${cv.linkedin ? "\\n" + cv.linkedin : ""}`;

  return intro + body1 + body2 + closing;
}

function summarizeJD(text) {
  // naive summary: pick sentences that contain keywords like "responsible", "require", "must", "experience"
  const s = text.replace(/\n/g, " ");
  const sentences = s.split(/(?<=[.?!])\s+/);
  const keywords = ["responsible", "require", "must", "experience", "skills", "knowledge", "role", "you will"];
  const picked = sentences.filter(sent => keywords.some(k => sent.toLowerCase().includes(k))).slice(0,3);
  if (picked.length) return picked.join(" ");
  // fallback: return first 1-2 sentences
  return sentences.slice(0,2).join(" ");
}

function generateWithOpenAI() {
  const key = document.getElementById("openai_key").value.trim();
  if (!key) {
    if (!confirm("No API key provided. Use template generator instead?")) return;
  }
  const job = {
    title: document.getElementById("jobtitle").value.trim(),
    company: document.getElementById("company").value.trim(),
    desc: document.getElementById("jobdesc").value.trim()
  };
  chrome.storage.local.get(["cvData"], (res) => {
    const cv = res.cvData || collectFromFields();
    const prompt = buildOpenAIPrompt(cv, job);

    chrome.runtime.sendMessage({ type: "OPENAI_REQUEST", key, prompt }, (resp) => {
      if (resp && resp.data && resp.data.choices && resp.data.choices[0]) {
        // choose content depending on API response shape
        const content = resp.data.choices[0].message ? resp.data.choices[0].message.content : (resp.data.choices[0].text || "");
        document.getElementById("coverout").value = content;
      } else {
        const err = (resp && resp.error) || "No response from OpenAI. Falling back to template.";
        alert("OpenAI request failed: " + err);
        document.getElementById("coverout").value = makeTemplateLetter(cv, job);
      }
    });
  });
}

function buildOpenAIPrompt(cv, job) {
  const name = `${cv.first_name || ""} ${cv.last_name || ""}`.trim();
  const cvSummary = `Name: ${name}
Email: ${cv.email || ""}
Phone: ${cv.phone || ""}
Summary: ${cv.summary || ""}
Skills: ${cv.skills ? cv.skills.join(", ") : ""}
Experience: ${cv.experience ? cv.experience.slice(0,5).join("; ") : ""}`;

  return `Write a professional, concise, and tailored one-page cover letter for the role of "${job.title}" at "${job.company}".
Use this CV data:
${cvSummary}

Here is the job description:
${job.desc || "(no job description provided)"}

Constraints:
- Address it to the hiring team at the company.
- Provide 3 short paragraphs: intro (why you're applying and a strong hook), middle (how your experience maps to their needs), closing (call to action).
- Keep it under ~350 words.
- Use a confident but humble tone.`;
}

