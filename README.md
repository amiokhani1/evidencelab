# EvidenceLab — Pre/Post-Test Assessment Analyser

A free browser-based monitoring, evaluation, accountability and learning (MEAL) tool by Emmanuel Ami-Okhani.

**Use the tool:** https://amiokhani1.github.io/evidencelab/

## What it does

- Import one combined Excel, CSV or TSV worksheet with participant identifiers and pre/post scores, or paste a table.
- Confirm the number of questions and maximum possible score; detect duplicates, incomplete assessments and invalid scores before analysis.
- Calculate knowledge gain in percentage points, mean, median, mode, sample standard deviation and variance, individual change, and optional subgroup or question-level results.
- Run two-sided paired-samples t-tests, Wilcoxon signed-rank tests and exact paired sign tests; report effect sizes and applicable confidence intervals.
- Copy or download high-resolution charts and export an Excel analysis workbook, audit, and editable narrative.

The built-in example is entirely synthetic. A paired assessment without a comparison group is not evidence of causal impact or long-term retention.

## Data protection

This static application processes spreadsheets and questionnaires locally in the visitor's browser memory. There is no participant-data upload, account requirement, analytics, server database or external analytics script. Exported files may contain participant identifiers; handle them appropriately.

## Source

This repository is the standalone source of the application. The public release is hosted on the professional GitHub Pages site linked above. The application is plain HTML, CSS and JavaScript ES modules in this folder. The browser reads XLSX and DOCX files using local ZIP/XML logic. PDF.js is bundled locally for extracting selectable text from PDF questionnaires; scanned PDFs require transcription. See `assets/PDFJS-LICENSE.txt` for the third-party Apache 2.0 licence.

The source is publicly visible on GitHub. No additional open-source licence is asserted for the original application code.

Professional profile: https://amiokhani1.github.io/

## Run and test locally

No package installation or backend is required. From the repository root, start a local static server with `python3 -m http.server 8000` and open `http://localhost:8000`. Use a current browser. For the included synthetic logic and export checks, run `node tests.mjs` (Node.js 20 or newer). The tests create a synthetic `test-export.xlsx`, which is excluded from version control.

## Maintainer

Emmanuel Ami-Okhani. Please report reproducible bugs using synthetic or anonymised examples. Never include sensitive participant records in public issues.
