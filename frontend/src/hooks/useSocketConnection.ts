/**
 * Socket Connection Hook
 * 
 * This hook manages WebSocket connection and translation event listeners.
 * Extracted from App.tsx to keep the main component clean and focused.
 * 
 * Responsibilities:
 * - Initialize WebSocket connection
 * - Set up translation event listeners
 * - Handle translation results and errors
 * - Clean up on unmount
 * 
 * Why a separate hook:
 * - Separation of concerns
 * - Reusable logic
 * - Easier to test
 * - Keeps App.tsx clean
 */

import { useEffect } from 'react';
import { socketService } from '../services/socketService';
import { useAppStore } from '../store/useAppStore';
import type { TranslationResult, TranslationError } from '../types';

/**
 * Hook to manage WebSocket connection and translation events
 * 
 * This hook:
 * 1. Connects to backend on mount
 * 2. Sets up event listeners for translation results/errors
 * 3. Updates Zustand store when translations arrive
 * 4. Cleans up on unmount
 */
export function useSocketConnection(): void {
  const updateSentence = useAppStore((state) => state.updateSentence);
  const addSentence = useAppStore((state) => state.addSentence);
  const setError = useAppStore((state) => state.setError);

  useEffect(() => {
    // Connect to backend
    socketService.connect();

    /**
     * Handle translation results from backend
     * 
     * FLOW:
     * 1. Backend receives 'translate:sentence' event
     * 2. Backend translates using TranslationService
     * 3. Backend emits 'translate:result' event
     * 4. This handler receives result and updates UI
     */
    const handleTranslationResult = (result: TranslationResult) => {
      console.log('[SocketConnection] 🔄 Processing translation result:', {
        original: result.originalText,
        translated: result.translatedText,
      });

      // Find matching sentence by original text and status
      const sentences = useAppStore.getState().sentences;
      const matchingSentence = sentences.find(
        (s) => s.text === result.originalText && s.status === 'translating'
      );

      if (matchingSentence) {
        console.log('[SocketConnection] ✅ Found matching sentence, updating:', matchingSentence.id);
        updateSentence(matchingSentence.id, {
          status: 'translated',
          translatedText: result.translatedText,
        });
      } else {
        console.warn('[SocketConnection] ⚠️ No matching sentence found, creating new one');
        // Handle out-of-order results
        const newSentence = {
          id: `sentence-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          text: result.originalText,
          translatedText: result.translatedText,
          timestamp: Date.now(),
          status: 'translated' as const,
        };
        addSentence(newSentence);
      }
    };

    /**
     * Handle translation errors from backend
     * 
     * FLOW:
     * 1. Backend translation fails
     * 2. Backend emits 'translate:error' event
     * 3. This handler receives error and updates UI
     */
    const handleTranslationError = (error: TranslationError) => {
      console.error('[SocketConnection] ❌ Processing translation error:', {
        error: error.error,
        originalText: error.originalText,
      });

      // Find matching sentence
      const sentences = useAppStore.getState().sentences;
      const matchingSentence = sentences.find(
        (s) => s.text === error.originalText && s.status === 'translating'
      );

      if (matchingSentence) {
        console.log('[SocketConnection] ✅ Found matching sentence for error, updating:', matchingSentence.id);
        updateSentence(matchingSentence.id, {
          status: 'error',
          error: error.error,
        });
      } else {
        console.warn('[SocketConnection] ⚠️ No matching sentence found for error');
      }

      // Set global error for user notification
      setError(error.error);
    };

    // Register event listeners
    socketService.setupTranslationListeners(
      handleTranslationResult,
      handleTranslationError
    );

    // Cleanup on unmount
    return () => {
      socketService.removeTranslationListeners();
      socketService.disconnect();
    };
  }, [updateSentence, addSentence, setError]);
}

