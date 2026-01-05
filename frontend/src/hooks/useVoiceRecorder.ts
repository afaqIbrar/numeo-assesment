/**
 * Voice Recorder Hook
 * 
 * This custom React hook manages voice recording using the Web Audio API.
 * It handles:
 * - Microphone access
 * - Audio recording
 * - Sentence detection (using silence detection)
 * - Audio processing
 * 
 * Why a custom hook:
 * - Reusable logic
 * - Clean component code
 * - Easy to test
 * - Encapsulates complex audio logic
 * 
 * Architecture:
 * - Uses MediaRecorder API for recording
 * - Uses Web Audio API for real-time audio analysis
 * - Implements silence detection for sentence segmentation
 * - Sends audio chunks for processing
 * 
 * Sentence Detection Strategy:
 * - Monitors audio levels in real-time
 * - Detects silence periods (low audio levels)
 * - When silence exceeds threshold, considers sentence complete
 * - Extracts text from audio (in real app, would use speech-to-text API)
 * - For this demo, we simulate sentence detection
 */

import { useRef, useCallback, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { socketService } from '../services/socketService';

// Type definitions for Web Speech API
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

/**
 * Configuration for voice recording
 * These values can be tuned based on requirements
 */
const RECORDING_CONFIG = {
  // Silence detection threshold (0-1, lower = more sensitive)
  silenceThreshold: 0.01,
  
  // Minimum silence duration to consider sentence complete (ms)
  silenceDuration: 1000, // 1 second
  
  // Minimum audio duration to consider valid (ms)
  minAudioDuration: 500, // 0.5 seconds
  
  // Audio sample rate
  sampleRate: 16000, // 16kHz is sufficient for speech
  
  // Force fallback mode (disable Web Speech API)
  // Set to true to test the simulated sentence detection
  // Set to false to use Web Speech API when available
  forceFallbackMode: false, // Change to true to test fallback
} as const;

/**
 * Voice Recorder Hook
 * 
 * Returns:
 * - startRecording: Function to start recording
 * - stopRecording: Function to stop recording
 * - isRecording: Boolean indicating if currently recording
 */
export function useVoiceRecorder() {
  // Refs to persist values across renders without causing re-renders
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Sentence detection state
  const silenceStartRef = useRef<number | null>(null);
  const currentSentenceRef = useRef<string>('');
  const sentenceStartTimeRef = useRef<number | null>(null);
  
  // Animation frame for real-time audio analysis
  const animationFrameRef = useRef<number | null>(null);
  
  // Timer for simulated sentence detection
  const sentenceDetectionTimerRef = useRef<number | null>(null);
  
  // Web Speech API for real speech-to-text
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isSpeechRecognitionSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  // Get state from store
  const recordingState = useAppStore((state) => state.recordingState);
  const setRecordingState = useAppStore((state) => state.setRecordingState);
  const addSentence = useAppStore((state) => state.addSentence);
  const updateSentence = useAppStore((state) => state.updateSentence);

  /**
   * Process a detected sentence
   * 
   * FLOW EXPLANATION:
   * 1. Sentence is detected (from simulation or real speech-to-text)
   * 2. Create sentence object with status 'pending'
   * 3. Add sentence to Zustand store (appears in UI)
   * 4. Update status to 'translating' (shows loading indicator)
   * 5. Send text to backend via WebSocket for translation
   * 6. Backend translates and sends back result
   * 7. App.tsx receives result and updates sentence to 'translated'
   * 
   * This function:
   * - Creates a sentence object
   * - Adds it to the store (status: 'pending')
   * - Updates status to 'translating'
   * - Sends text to backend via socketService.sendTranslationRequest()
   * 
   * Note: In a real application, this would:
   * - Receive text from speech-to-text API
   * - Validate the text
   * - Then send for translation
   * 
   * IMPORTANT: This must be defined BEFORE analyzeAudio and simulateSentenceDetection
   * because they both reference this function.
   */
  const processSentence = useCallback((text: string, timestamp: number) => {
    // Generate unique ID for the sentence
    const sentenceId = `sentence-${timestamp}-${Math.random().toString(36).substr(2, 9)}`;

    console.log('[VoiceRecorder] 🎤 Processing sentence:', {
      id: sentenceId,
      text: text,
      timestamp: new Date(timestamp).toISOString(),
    });

    // Create sentence object with initial status 'pending'
    const sentence = {
      id: sentenceId,
      text: text, // In real app, this would be from speech-to-text API
      timestamp,
      status: 'pending' as const,
    };

    // Add to store - this makes it appear in the UI
    addSentence(sentence);
    console.log('[VoiceRecorder] ✅ Sentence added to store');

    // Update status to 'translating' - shows loading indicator in UI
    updateSentence(sentenceId, { status: 'translating' });
    console.log('[VoiceRecorder] 🔄 Status updated to translating');

    // Send text to backend for translation via WebSocket
    // This emits 'translate:sentence' event to backend
    // Backend will translate and emit 'translate:result' back
    socketService.sendTranslationRequest(sentence.text);
    console.log('[VoiceRecorder] 📤 Translation request sent to backend');
  }, [addSentence, updateSentence]);

  /**
   * Analyze audio in real-time to detect silence
   * 
   * This function:
   * - Gets audio data from the analyser
   * - Calculates average volume
   * - Detects silence periods
   * - Triggers sentence completion when silence detected
   * 
   * Why real-time analysis:
   * - Immediate feedback
   * - Can detect sentence boundaries
   * - Better user experience
   */
  const analyzeAudio = useCallback(() => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(dataArray);

    // Calculate average volume
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const normalized = (dataArray[i] - 128) / 128;
      sum += Math.abs(normalized);
    }
    const averageVolume = sum / dataArray.length;

    const now = Date.now();

    // Check if audio level is below threshold (silence)
    if (averageVolume < RECORDING_CONFIG.silenceThreshold) {
      // Start tracking silence if not already
      if (silenceStartRef.current === null) {
        silenceStartRef.current = now;
      } else {
        // Check if silence duration exceeds threshold
        const silenceDuration = now - silenceStartRef.current;
        if (silenceDuration >= RECORDING_CONFIG.silenceDuration) {
          // Sentence complete!
          if (currentSentenceRef.current.trim().length > 0) {
            const sentenceDuration = sentenceStartTimeRef.current
              ? now - sentenceStartTimeRef.current
              : 0;

            // Only process if sentence is long enough
            if (sentenceDuration >= RECORDING_CONFIG.minAudioDuration) {
              processSentence(currentSentenceRef.current, now);
            }

            // Reset for next sentence
            currentSentenceRef.current = '';
            sentenceStartTimeRef.current = null;
          }
          silenceStartRef.current = null;
        }
      }
    } else {
      // Audio detected - reset silence tracking
      silenceStartRef.current = null;
      
      // Start tracking new sentence if not already
      if (sentenceStartTimeRef.current === null) {
        sentenceStartTimeRef.current = now;
      }
    }

    // Continue analysis
    if (recordingState === 'recording') {
      animationFrameRef.current = requestAnimationFrame(analyzeAudio);
    }
  }, [recordingState, processSentence]);

  /**
   * Simulate sentence detection
   * 
   * In a real application, this would:
   * - Send audio chunks to a speech-to-text API (e.g., Web Speech API, Google Cloud Speech)
   * - Receive transcribed text
   * - Detect sentence boundaries from the transcription
   * 
   * For this demo, we simulate sentence detection by:
   * - Using silence detection to identify potential sentence boundaries
   * - Generating placeholder text that represents detected speech
   * - In production, replace this with actual speech-to-text API calls
   */
  const simulateSentenceDetection = useCallback(() => {
    if (recordingState !== 'recording') return;

    // Simulate detecting a sentence after some audio activity
    // In real app, this would be triggered by actual speech-to-text results
    const mockSentences = [
      'Hello, how are you?',
      'I am learning to speak Spanish.',
      'The weather is nice today.',
      'Can you help me with this?',
      'Thank you very much.',
    ];

    // Randomly select a mock sentence (in real app, this would be from speech-to-text)
    const randomSentence = mockSentences[Math.floor(Math.random() * mockSentences.length)];
    
    processSentence(randomSentence, Date.now());

    // Schedule next sentence detection (simulating continuous speech)
    // In real app, this would be event-driven from speech-to-text API
    const nextDetectionDelay = 3000 + Math.random() * 2000; // 3-5 seconds
    sentenceDetectionTimerRef.current = window.setTimeout(simulateSentenceDetection, nextDetectionDelay);
  }, [recordingState, processSentence]);

  /**
   * Start voice recording
   * 
   * This function:
   * - Requests microphone access
   * - Sets up MediaRecorder
   * - Sets up Web Audio API for real-time analysis
   * - Starts recording and analysis
   */
  const startRecording = useCallback(async () => {
    try {
      setRecordingState('recording');

      // Request microphone access
      // This will prompt the user for permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: RECORDING_CONFIG.sampleRate,
          channelCount: 1, // Mono is sufficient for speech
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      // Set up MediaRecorder for audio capture
      // This is used to capture audio chunks
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus', // WebM format with Opus codec
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      // Handle audio data chunks
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // Set up Web Audio API for real-time analysis
      // This allows us to analyze audio levels in real-time
      const audioContext = new AudioContext({ sampleRate: RECORDING_CONFIG.sampleRate });
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      
      // Configure analyser
      analyser.fftSize = 2048; // FFT size for frequency analysis
      analyser.smoothingTimeConstant = 0.8; // Smoothing factor
      
      source.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      // Start recording
      mediaRecorder.start(100); // Collect data every 100ms

      // Start real-time audio analysis
      // This will detect silence and trigger sentence completion
      analyzeAudio();

      // Initialize Web Speech API for real speech-to-text
      // Check if we should use speech recognition or force fallback mode
      if (isSpeechRecognitionSupported && !RECORDING_CONFIG.forceFallbackMode) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = true; // Keep listening continuously
        recognition.interimResults = true; // Get interim results as user speaks
        recognition.lang = 'en-US'; // Set language (can be made configurable)
        
        // Handle speech recognition results
        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let interimTranscript = '';
          let finalTranscript = '';
          
          // Process all results
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            
            if (event.results[i].isFinal) {
              // Final result - this is a complete sentence
              finalTranscript += transcript;
            } else {
              // Interim result - user is still speaking
              interimTranscript += transcript;
            }
          }
          
          // Update current sentence with interim results (for real-time display)
          if (interimTranscript) {
            currentSentenceRef.current = interimTranscript;
          }
          
          // Process final transcript when sentence is complete
          if (finalTranscript) {
            const trimmedText = finalTranscript.trim();
            if (trimmedText.length > 0) {
              console.log('[VoiceRecorder] 🎙️ Final transcript:', trimmedText);
              processSentence(trimmedText, Date.now());
              // Reset for next sentence
              currentSentenceRef.current = '';
            }
          }
        };
        
        // Handle errors
        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          console.error('[VoiceRecorder] Speech recognition error:', event.error);
          if (event.error === 'no-speech') {
            // No speech detected - this is normal, just continue
            return;
          }
          // For other errors, fall back to simulation
          console.warn('[VoiceRecorder] Falling back to simulated sentence detection');
          sentenceDetectionTimerRef.current = window.setTimeout(simulateSentenceDetection, 2000);
        };
        
        // Handle when recognition ends
        recognition.onend = () => {
          // Restart recognition if still recording
          // Use getState() to get current recording state
          const currentState = useAppStore.getState().recordingState;
          if (currentState === 'recording') {
            try {
              recognition.start();
            } catch (error) {
              console.error('[VoiceRecorder] Error restarting recognition:', error);
            }
          }
        };
        
        recognitionRef.current = recognition;
        
        // Start speech recognition
        try {
          recognition.start();
          console.log('[VoiceRecorder] 🎙️ Speech recognition started');
        } catch (error) {
          console.error('[VoiceRecorder] Error starting speech recognition:', error);
          // Fall back to simulation if speech recognition fails
          console.warn('[VoiceRecorder] Falling back to simulated sentence detection');
          sentenceDetectionTimerRef.current = window.setTimeout(simulateSentenceDetection, 2000);
        }
      } else {
        // Browser doesn't support Web Speech API OR fallback mode is forced - use simulation
        if (RECORDING_CONFIG.forceFallbackMode) {
          console.log('[VoiceRecorder] 🔧 Fallback mode enabled (forced), using simulated detection');
        } else {
          console.warn('[VoiceRecorder] Web Speech API not supported, using simulated detection');
        }
        sentenceDetectionTimerRef.current = window.setTimeout(simulateSentenceDetection, 2000);
      }

      console.log('[VoiceRecorder] Recording started');
    } catch (error) {
      console.error('[VoiceRecorder] Error starting recording:', error);
      setRecordingState('error');
      useAppStore.getState().setError(
        error instanceof Error
          ? error.message
          : 'Failed to start recording. Please check microphone permissions.'
      );
    }
  }, [setRecordingState, analyzeAudio, simulateSentenceDetection]);

  /**
   * Stop voice recording
   * 
   * This function:
   * - Stops MediaRecorder
   * - Stops audio analysis
   * - Closes audio context
   * - Stops media stream
   * - Processes any remaining sentence
   */
  const stopRecording = useCallback(() => {
    try {
      setRecordingState('processing');

      // Stop audio analysis
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      // Stop sentence detection simulation
      if (sentenceDetectionTimerRef.current !== null) {
        clearTimeout(sentenceDetectionTimerRef.current);
        sentenceDetectionTimerRef.current = null;
      }

      // Stop speech recognition
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
          recognitionRef.current = null;
          console.log('[VoiceRecorder] 🎙️ Speech recognition stopped');
        } catch (error) {
          console.error('[VoiceRecorder] Error stopping speech recognition:', error);
        }
      }

      // Process any remaining sentence
      if (currentSentenceRef.current.trim().length > 0 && sentenceStartTimeRef.current) {
        const now = Date.now();
        const sentenceDuration = now - sentenceStartTimeRef.current;
        if (sentenceDuration >= RECORDING_CONFIG.minAudioDuration) {
          processSentence(currentSentenceRef.current, now);
        }
      }

      // Stop MediaRecorder
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }

      // Close audio context
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }

      // Stop media stream (releases microphone)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      // Clean up refs
      mediaRecorderRef.current = null;
      analyserRef.current = null;
      audioChunksRef.current = [];
      currentSentenceRef.current = '';
      sentenceStartTimeRef.current = null;
      silenceStartRef.current = null;
      sentenceDetectionTimerRef.current = null;

      setRecordingState('idle');
      console.log('[VoiceRecorder] Recording stopped');
    } catch (error) {
      console.error('[VoiceRecorder] Error stopping recording:', error);
      setRecordingState('error');
      useAppStore.getState().setError(
        error instanceof Error
          ? error.message
          : 'Failed to stop recording.'
      );
    }
  }, [setRecordingState, processSentence]);

  /**
   * Cleanup on unmount
   * 
   * Ensures resources are released when component unmounts
   */
  useEffect(() => {
    return () => {
      if (recordingState === 'recording') {
        stopRecording();
      }
    };
  }, [recordingState, stopRecording]);

  return {
    startRecording,
    stopRecording,
    isRecording: recordingState === 'recording',
  };
}

