# ResumeLens

**A clearer résumé. A stronger next step.**

ResumeLens is a mobile-friendly, evidence-first résumé reviewer for students, first-time applicants, career switchers and experienced applicants. It uses transparent TypeScript rules, not a paid AI API, ATS simulation, hiring prediction or account system. All samples and fixtures are fictional.

## Quick start (Windows / VS Code)

Prerequisites: Node.js **22.16+** with npm, Python **3.10+** with pip. From the extracted `ResumeLens` folder, open a terminal:

```powershell
python -m pip install -r requirements.txt
npm install
npm run dev
```

Open **http://localhost:3000**. If `python` is not recognized, install Python with PATH enabled, or set `$env:PYTHON_BIN` to the absolute path of your Python executable. The extraction subprocess uses `python` by default. For a production Next.js run:

```powershell
npm run build
npm start
```

Use a Node host that can run a Python subprocess and install the Python dependencies; this is not a static-only hosting deployment. No database, API key, environment secret, or login is needed. On public hosting, configure TLS, resource limits, upload rate limits and disable body logging in the proxy/observability layer. Review dependency updates and `npm audit` before public release.

### Lightweight local preview (no npm install necessary)

A precompiled copy of the same TypeScript browser UI is included. Once Python dependencies are installed, you can run it directly with Node:

```powershell
python -m pip install -r requirements.txt
node scripts/preview.mjs
```

Open **http://127.0.0.1:3000**. The preview is intentionally bound to loopback and is not a replacement for the production Next.js server. It uses the same review engine and extraction handler, including uploads. If you edit the TypeScript, run `npm run preview` after installing npm dependencies to recompile. To choose another port in PowerShell: `$env:PORT="8765"`.

## Usage

1. Upload a PDF/DOCX (5 MB max), paste text, or load a clearly fictional sample pair. Check and correct the editable extracted text against your source, especially columns, tables and headings.
2. Optionally paste a job description. Separate required/preferred qualifications onto individual lines for best results. Click **Analyze résumé**.
3. Start with three priority actions. Inspect the quoted original text, Too much / Missing / Keep, requirement evidence, and the separate parsing & structure review. Use **Locate in résumé** to select an excerpt in the original preview.
4. Accept, edit, or undo individual conservative changes; use the manual line editor for anything else. A blank accepted suggestion removes a line. Copy or download a UTF-8 `.txt` file. The export preview also supports direct edits; later bullet changes rebuild it from accepted edits. Reset clears the current browser workspace. Closing/reloading loses it too.

## How the rules work

| Rule | Behavior |
| --- | --- |
| Priority | Sort findings using fixed impact weights: extraction warnings 100; broad claims 95; required qualification gaps 92/82; repeated lines 90; missing concrete evidence 88; unclear headings 86; generic wording and other review prompts lower. Keep the first three distinct categories; fill remaining spots with general verification prompts. These are heuristics, not a fit score. |
| Too much | Detect repeated normalized lines, selected buzzwords and overbroad claims, and potentially irrelevant personal details. No arbitrary page limit. |
| Missing | Distinguish potentially useful contextual details (actual actions, projects, education, volunteering) from stated job requirements that are not fully evidenced. Prompts ask for real facts instead of generating metrics. |
| Keep | Preserve action-oriented lines with substantive wording, including coursework, projects, volunteering and part-time work. A surfaced line is not an independent fact-check. |
| Required / preferred | Explicit headings and cue words classify lines. Other lines remain **Unspecified**; the rules cannot reliably tell a title/responsibility from a qualification in arbitrary prose. |
| Evidence status | **Supported**: direct known concept match or exact wording with an action/educational context, without complex qualifiers. **Partial**: related words, skill-only mentions, duration, credentials, alternative requirements or other complex conditions requiring manual review. **Not evidenced**: no matching excerpt surfaced, not a declaration of missing ability. |
| Matching | Case-insensitive word boundaries, a limited skill-alias dictionary, and lexical overlap; selected negative phrases are excluded. Exact source excerpts are displayed. No semantic model, broad synonym coverage, date arithmetic or verification of certificates. |
| Rewrites | Only duplicate removal, optional personal-detail removal and limited filler-intensifier removal are automatically proposed. Stronger claims require user-confirmed facts. Manual user edits are not independently validated. |
| Structure | Email-shaped text, conventional headings, very long lines and possible extraction damage. This is not a visual layout or real ATS compatibility test. |

## Architecture and privacy

- **Next.js App Router + TypeScript**: `app/`, `src/ui.ts`, `src/engine.ts`, `src/samples.ts`.
- **Extraction:** Next.js `POST /api/extract` calls `server/handler.mjs`, which runs `server/extract.py` using pypdf for PDFs and ZIP + defused XML for DOCX. The raw file is streamed with a 5 MB limit, checked for type/signature, processed in memory and not written to disk by the app. DOCX expansion, PDF page count, extraction concurrency, output length and subprocess time are limited. No OCR: image-only documents prompt manual paste. DOCX body text is supported; headers, floating shapes and complex layouts may not be extracted faithfully. PDF reading order may be imperfect.
- **Review:** runs entirely in the browser after extraction or paste. The job description and pasted text are never sent to the server by the review engine. The upload itself goes to the app's server for extraction; on local setup that server is your own computer. No third-party provider or telemetry. No persistent storage or raw résumé logging is implemented. Hosting infrastructure can have its own request/access logs, so public deployment needs a privacy review.
- **Safety:** strings from uploads, input and analysis are escaped before rendering; no user HTML or document scripts execute. The extraction result is plain text. No instructions in a résumé/JD are interpreted as commands. Reset clears the UI state and aborts the client upload request; already-running server extraction may finish, then the transient bytes are discarded.
- **Scope:** no accounts, billing, automatic applications, AI rewrites, scoring or hiring predictions. No official ATS score is displayed.

## Tests

```powershell
npm test
npm run typecheck
npm run build
```

`npm test` runs Node's built-in test runner and Python unittest. Fixtures are synthetic PDF, DOCX and scanned-image PDF documents. There are nine Node tests (six engine, three extraction-to-export integration) and five Python extraction tests. Optional browser test:

```powershell
python -m pip install playwright
python -m playwright install chromium
$env:PORT="8765"
node scripts/preview.mjs
```

In a separate terminal: `python tests/browser_e2e.py`. The script exercises sample loading, evidence, accept/undo, actual downloads, reset, real file uploads, scan fallback and mobile overflow checks. Set `TEST_URL` if the app runs on another URL. For Chromium already installed, set `CHROMIUM_BIN` to its executable.

### Verification performed in the delivery environment

- **Passed:** all 14 automated engine/extraction/integration tests; strict TypeScript compilation of shared browser code; a real HTTP PDF upload to the running lightweight preview server returned the expected text. PDF/DOCX extraction-to-review-to-export integration uses the same handler as the Next route.
- **Not verified:** a full Next.js install/build/typecheck (npm registry DNS/network unavailable), and browser end-to-end execution (Chromium navigation blocked by environment policy). The browser regression script is included for local execution; no visual or browser-level test is claimed to have passed.
- The app is a functional local source project, not a publicly hosted URL. The initial version deliberately uses a rule-based engine and a Python extraction helper to avoid any paid API and to test actual document extraction in the available environment.
