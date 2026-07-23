# Voice Bridge

A hands-free voice interface for development workflows. Fully offline - zero network requests.

## Three Modes

### 1. Narrator (index.html)
Paste text, hear it read aloud with configurable voice, speed, and pitch. Uses Windows built-in speechSynthesis. Deep male voices sorted to top.

### 2. Soul Recording (soul-recording.html)
Record voice narration + screenshots while working. Captures a timestamped timeline of everything you say and see, then generates a structured report for AI consumption.

### 3. Workflow Recorder (workflow-recorder.html)
Full screen-capture + voice + DOM observation. Records your screen, transcribes narration, logs page navigations and markers (decision points, key actions, problems). Exports structured transcripts.

## Features

- Completely offline - zero network requests
- Windows-only speech engines (built-in browser APIs)
- Voice recognition (Web Speech API)
- Screen capture (MediaRecorder + Screen Capture API)
- Timestamped event logging
- Structured transcript export for AI consumption
- Safe for sensitive/internal content

## Tech Stack

- HTML5
- Vanilla JavaScript
- Web Speech API (recognition + synthesis)
- MediaRecorder API
- Screen Capture API
- No frameworks, no dependencies, no build step

## How to Use

Open any of the HTML files directly in your browser. No server needed.

## Built By

Leo Marquez - AI Agent Developer
