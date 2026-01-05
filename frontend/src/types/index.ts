/**
 * Type Definitions
 * 
 * Centralized type definitions for the entire frontend application.
 * This ensures type safety across components and services.
 * 
 * Why centralized types:
 * - Single source of truth
 * - Easy to refactor
 * - Better IDE autocomplete
 * - Prevents type mismatches
 */

/**
 * Translation result received from the backend
 * Matches the backend TranslationResult interface
 */
export interface TranslationResult {
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  confidence?: number;
}

/**
 * Translation error received from the backend
 */
export interface TranslationError {
  error: string;
  originalText: string;
}

/**
 * Recording state
 * Tracks the current state of voice recording
 */
export type RecordingState = 'idle' | 'recording' | 'processing' | 'error';

/**
 * Sentence with its translation status
 * Used to display sentences and their translations in the UI
 */
export interface Sentence {
  id: string; // Unique identifier for React keys
  text: string; // Original spoken text
  translatedText?: string; // Translated text (when available)
  timestamp: number; // When the sentence was captured
  status: 'pending' | 'translating' | 'translated' | 'error'; // Translation status
  error?: string; // Error message if translation failed
}

/**
 * App state managed by Zustand
 * This is the global state for the entire application
 */
export interface AppState {
  // Recording state
  recordingState: RecordingState;
  
  // Sentences captured during recording
  sentences: Sentence[];
  
  // Connection state with backend
  isConnected: boolean;
  
  // Error message (if any)
  error: string | null;
  
  // Actions
  setRecordingState: (state: RecordingState) => void;
  addSentence: (sentence: Sentence) => void;
  updateSentence: (id: string, updates: Partial<Sentence>) => void;
  setConnected: (connected: boolean) => void;
  setError: (error: string | null) => void;
  clearSentences: () => void;
  reset: () => void;
}


