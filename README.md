
# AutoJobFiller

AutoJobFiller is a Chrome extension that automatically fills out job applications and generates personalized cover letters based on your CV.  
It runs locally using an Ollama model, so no API keys or online connections are required.

---

## Features

- Automatically fills common job form fields using your stored CV.
- Generates professional cover letters tailored to each job description.
- Uses a local Ollama model (e.g., Llama 3, Mistral) for text generation.
- Works completely offline.
- Keeps all data on your machine.

---

## Project Structure

```

AutoJobFiller/
├── manifest.json
├── background.js
├── content.js
├── popup.html
├── popup.js
├── options.html
└── icons/
├── icon16.png
├── icon48.png
└── icon128.png

```

---

## Requirements

- **Google Chrome** (Manifest V3 support)
- **Ollama** installed and running locally  
  You can install it from: https://ollama.ai  

Default Ollama endpoint: `http://localhost:11434/api/generate`

---

## Installation

1. Clone or download this repository:
   ```bash
   git clone https://github.com/yourusername/autojobfiller
   cd autojobfiller
````

2. Open **Google Chrome** and go to:

   ```
   chrome://extensions/
   ```

3. Enable **Developer Mode** (toggle in the top-right corner).

4. Click **Load unpacked** and select the extension folder.

5. Make sure Ollama is running:

   ```bash
   ollama serve
   ```

6. Open the extension from the toolbar popup.

---

## Usage

1. Paste or upload your CV in the extension popup (stored locally).
2. Navigate to a job posting and click “Autofill” to populate form fields.
3. Click “Generate Cover Letter” to produce a tailored letter for that job.

---

## Configuration

* You can modify the model used in `background.js`:

  ```js
  model: "llama3"
  ```

  Replace with another model you’ve downloaded (e.g., `"mistral"`).

* Update CV information in the popup or options page.

---

## Notes

* The extension works best on common job platforms but may require tweaking `content.js` for custom sites.
* All processing happens locally through Ollama. No data leaves your computer.

---

## License

This project is open source and available under the MIT License.




