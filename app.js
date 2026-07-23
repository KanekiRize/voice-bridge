/**
 * Kiro Voice Bridge — Fully Offline Edition
 * 
 * PRIVACY: This app uses ONLY the browser's built-in speechSynthesis API.
 * No network requests. No cloud APIs. No data leaves the machine.
 * Safe for Amazon-internal content.
 */

(function () {
  'use strict';

  // --- DOM refs ---
  const voiceSelect = document.getElementById('voice-select');
  const rateSlider = document.getElementById('rate');
  const rateVal = document.getElementById('rate-val');
  const pitchSlider = document.getElementById('pitch');
  const pitchVal = document.getElementById('pitch-val');
  const volumeSlider = document.getElementById('volume');
  const volumeVal = document.getElementById('volume-val');

  const responseText = document.getElementById('response-text');
  const narrateBtn = document.getElementById('narrate-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const stopBtn = document.getElementById('stop-btn');
  const ttsStatus = document.getElementById('tts-status');

  // --- State ---
  let isPaused = false;
  let isSpeaking = false;

  // --- Storage (local only, no network) ---
  function saveLocal(key, value) {
    try {
      localStorage.setItem('kiro-vb-' + key, value);
    } catch (e) {
      // localStorage unavailable — silent fail, non-critical
    }
  }

  function loadLocal(key) {
    try {
      return localStorage.getItem('kiro-vb-' + key) || '';
    } catch (e) {
      return '';
    }
  }

  // --- Init ---
  function init() {
    loadVoices();

    // Chrome loads voices async
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = loadVoices;
    }

    // Restore saved settings
    const savedRate = loadLocal('rate');
    const savedPitch = loadLocal('pitch');
    const savedVolume = loadLocal('volume');

    if (savedRate) { rateSlider.value = savedRate; rateVal.textContent = parseFloat(savedRate).toFixed(1); }
    if (savedPitch) { pitchSlider.value = savedPitch; pitchVal.textContent = parseFloat(savedPitch).toFixed(1); }
    if (savedVolume) { volumeSlider.value = savedVolume; volumeVal.textContent = parseFloat(savedVolume).toFixed(1); }

    // Slider listeners
    rateSlider.addEventListener('input', () => {
      rateVal.textContent = parseFloat(rateSlider.value).toFixed(1);
      saveLocal('rate', rateSlider.value);
    });
    pitchSlider.addEventListener('input', () => {
      pitchVal.textContent = parseFloat(pitchSlider.value).toFixed(1);
      saveLocal('pitch', pitchSlider.value);
    });
    volumeSlider.addEventListener('input', () => {
      volumeVal.textContent = parseFloat(volumeSlider.value).toFixed(1);
      saveLocal('volume', volumeSlider.value);
    });
    voiceSelect.addEventListener('change', () => {
      saveLocal('voiceName', voiceSelect.value);
    });

    // TTS controls
    narrateBtn.addEventListener('click', handleNarrate);
    pauseBtn.addEventListener('click', handlePause);
    stopBtn.addEventListener('click', handleStop);
  }

  // --- Load local voices ---
  function loadVoices() {
    const voices = speechSynthesis.getVoices();
    if (voices.length === 0) return;

    voiceSelect.innerHTML = '';

    // Sort: prefer deeper/narrator-style voices (English, male keywords)
    const sorted = [...voices].sort((a, b) => {
      return voiceScore(b) - voiceScore(a);
    });

    sorted.forEach((voice) => {
      const opt = document.createElement('option');
      opt.value = voice.name;
      opt.textContent = `${voice.name} (${voice.lang})`;
      if (voice.localService) {
        opt.textContent += ' [LOCAL]';
      }
      voiceSelect.appendChild(opt);
    });

    // Restore saved voice
    const savedVoice = loadLocal('voiceName');
    if (savedVoice) {
      voiceSelect.value = savedVoice;
    }
  }

  function voiceScore(voice) {
    const name = voice.name.toLowerCase();
    let score = 0;
    // Prefer local voices (no network)
    if (voice.localService) score += 5;
    // Prefer English
    if (voice.lang.startsWith('en')) score += 3;
    // Prefer male/deep sounding names
    if (name.includes('david')) score += 2;
    if (name.includes('mark')) score += 2;
    if (name.includes('guy')) score += 2;
    if (name.includes('james')) score += 2;
    if (name.includes('daniel')) score += 1;
    if (name.includes('george')) score += 1;
    // Avoid female-coded names for narrator preference (user can override)
    if (name.includes('zira') || name.includes('hazel') || name.includes('susan')) score -= 1;
    return score;
  }

  // --- TTS ---
  function handleNarrate() {
    const text = responseText.value.trim();
    if (!text) {
      ttsStatus.textContent = 'Paste a response first.';
      return;
    }

    // Clear any previous speech state
    handleStop();

    // Clean text for better narration (strip markdown code fences, excessive symbols)
    const cleanedText = cleanForSpeech(text);

    // Split into chunks — speechSynthesis has a ~200-300 char limit per utterance in some browsers
    const chunks = splitIntoChunks(cleanedText, 200);

    isSpeaking = true;
    isPaused = false;
    pauseBtn.disabled = false;
    stopBtn.disabled = false;
    narrateBtn.disabled = true;
    ttsStatus.textContent = 'Speaking...';

    speakChunks(chunks, 0);
  }

  function speakChunks(chunks, index) {
    if (index >= chunks.length || !isSpeaking) {
      finishSpeaking();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[index]);

    // Apply settings
    utterance.rate = parseFloat(rateSlider.value);
    utterance.pitch = parseFloat(pitchSlider.value);
    utterance.volume = parseFloat(volumeSlider.value);

    // Set voice
    const voices = speechSynthesis.getVoices();
    const selectedVoice = voices.find(v => v.name === voiceSelect.value);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onend = () => {
      if (isSpeaking) {
        speakChunks(chunks, index + 1);
      }
    };

    utterance.onerror = (e) => {
      console.warn('Speech error:', e.error);
      if (isSpeaking) {
        speakChunks(chunks, index + 1);
      }
    };

    speechSynthesis.speak(utterance);
  }

  function finishSpeaking() {
    isSpeaking = false;
    isPaused = false;
    narrateBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = true;
    pauseBtn.textContent = '⏸ Pause';
    ttsStatus.textContent = 'Done.';
  }

  function handlePause() {
    if (isPaused) {
      speechSynthesis.resume();
      isPaused = false;
      pauseBtn.textContent = '⏸ Pause';
      ttsStatus.textContent = 'Speaking...';
    } else {
      speechSynthesis.pause();
      isPaused = true;
      pauseBtn.textContent = '▶ Resume';
      ttsStatus.textContent = 'Paused.';
    }
  }

  function handleStop() {
    speechSynthesis.cancel();
    isSpeaking = false;
    isPaused = false;
    narrateBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = true;
    pauseBtn.textContent = '⏸ Pause';
    ttsStatus.textContent = '';
  }

  // --- Text cleaning ---
  function cleanForSpeech(text) {
    return text
      // Remove code fences
      .replace(/```[\s\S]*?```/g, ' (code block omitted) ')
      // Remove inline code
      .replace(/`([^`]+)`/g, '$1')
      // Remove markdown headers
      .replace(/^#{1,6}\s+/gm, '')
      // Remove markdown bold/italic
      .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
      // Remove markdown links, keep text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // Remove bullet points
      .replace(/^[\s]*[-*•]\s+/gm, '')
      // Remove pipe tables
      .replace(/\|[^\n]+\|/g, '')
      // Remove horizontal rules
      .replace(/^---+$/gm, '')
      // Collapse multiple newlines
      .replace(/\n{3,}/g, '\n\n')
      // Collapse multiple spaces
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  // --- Chunking (avoids speechSynthesis truncation bug) ---
  function splitIntoChunks(text, maxLen) {
    const sentences = text.match(/[^.!?]+[.!?]+|\s*[^.!?]+$/g) || [text];
    const chunks = [];
    let current = '';

    for (const sentence of sentences) {
      if ((current + sentence).length > maxLen && current.length > 0) {
        chunks.push(current.trim());
        current = sentence;
      } else {
        current += sentence;
      }
    }

    if (current.trim()) {
      chunks.push(current.trim());
    }

    return chunks;
  }

  // --- Boot ---
  init();
})();
