/**
 * Application State Store (Zustand)
 * 
 * This file manages the global application state using Zustand.
 * 
 * Why Zustand over Context API or Redux:
 * - Simpler API, less boilerplate
 * - Better performance (no unnecessary re-renders)
 * - Easy to use with TypeScript
 * - Small bundle size
 * - No provider needed at root
 * 
 * State managed here:
 * - Recording state (idle, recording, processing, error)
 * - List of sentences with translations
 * - WebSocket connection status
 * - Error messages
 * 
 * Actions:
 * - Update recording state
 * - Add/update sentences
 * - Manage connection status
 * - Error handling
 * - Reset functionality
 */

import { create } from 'zustand';
import type { AppState, Sentence, RecordingState } from '../types';

/**
 * Create the Zustand store
 * 
 * This is a single store that manages all application state.
 * Components can subscribe to specific parts of the state
 * to avoid unnecessary re-renders.
 */
export const useAppStore = create<AppState>((set) => ({
  // Initial state
  recordingState: 'idle',
  sentences: [],
  isConnected: false,
  error: null,

  /**
   * Update recording state
   * 
   * Used when starting/stopping recording or handling errors
   */
  setRecordingState: (state: RecordingState) => {
    set({ recordingState: state });
  },

  /**
   * Add a new sentence to the list
   * 
   * Called when a sentence is detected from voice input.
   * The sentence starts with status 'pending' and will be
   * updated as translation progresses.
   */
  addSentence: (sentence: Sentence) => {
    set((state) => ({
      sentences: [...state.sentences, sentence],
    }));
  },

  /**
   * Update an existing sentence
   * 
   * Used to update sentence status, add translation, or add errors.
   * This is called when:
   * - Translation starts (status: 'translating')
   * - Translation completes (status: 'translated', translatedText added)
   * - Translation fails (status: 'error', error message added)
   */
  updateSentence: (id: string, updates: Partial<Sentence>) => {
    set((state) => ({
      sentences: state.sentences.map((sentence) =>
        sentence.id === id ? { ...sentence, ...updates } : sentence
      ),
    }));
  },

  /**
   * Update WebSocket connection status
   * 
   * Used by the WebSocket service to notify the UI
   * when connection is established or lost.
   */
  setConnected: (connected: boolean) => {
    set({ isConnected: connected });
  },

  /**
   * Set error message
   * 
   * Used for displaying error messages to the user.
   * Can be set to null to clear errors.
   */
  setError: (error: string | null) => {
    set({ error });
  },

  /**
   * Clear all sentences
   * 
   * Used when starting a new recording session.
   */
  clearSentences: () => {
    set({ sentences: [] });
  },

  /**
   * Reset entire application state
   * 
   * Used to reset the app to initial state.
   * Useful for error recovery or starting fresh.
   */
  reset: () => {
    set({
      recordingState: 'idle',
      sentences: [],
      isConnected: false,
      error: null,
    });
  },
}));

