/**
 * WebSocket Service
 * 
 * This service manages the Socket.io connection to the backend.
 * It handles:
 * - Connection lifecycle
 * - Sending translation requests
 * - Receiving translation results
 * - Error handling
 * - Reconnection logic
 * 
 * Why a separate service:
 * - Separation of concerns
 * - Reusable across components
 * - Easy to test
 * - Centralized connection management
 * 
 * Architecture:
 * - Singleton pattern (single connection per app)
 * - Event-based communication
 * - Automatic reconnection (handled by Socket.io)
 */

import { io, Socket } from 'socket.io-client';
import type { TranslationResult, TranslationError } from '../types';
import { useAppStore } from '../store/useAppStore';

/**
 * WebSocket Service Class
 * 
 * Manages the Socket.io connection and provides methods
 * for sending/receiving translation requests.
 */
class SocketService {
  private socket: Socket | null = null;
  private backendUrl: string;

  constructor(backendUrl: string = 'http://localhost:3001') {
    this.backendUrl = backendUrl;
  }

  /**
   * Connect to the backend WebSocket server
   * 
   * This method:
   * - Creates a Socket.io connection
   * - Sets up event listeners
   * - Updates app state with connection status
   * - Handles reconnection automatically
   * 
   * Why Socket.io over raw WebSocket:
   * - Automatic reconnection
   * - Better error handling
   * - Fallback to polling if WebSocket fails
   * - Room/namespace support for scaling
   */
  connect(): void {
    // Don't create multiple connections
    if (this.socket?.connected) {
      console.log('[Socket] Already connected');
      return;
    }

    console.log(`[Socket] Connecting to ${this.backendUrl}...`);

    // Create Socket.io connection
    // The connection is established automatically
    this.socket = io(this.backendUrl, {
      // Reconnection settings
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
      
      // Timeout settings
      timeout: 20000,
      
      // Transport settings
      transports: ['websocket', 'polling'], // Try WebSocket first, fallback to polling
    });

    // Connection successful
    this.socket.on('connect', () => {
      console.log('[Socket] Connected:', this.socket?.id);
      useAppStore.getState().setConnected(true);
      useAppStore.getState().setError(null);
    });

    // Connection failed
    this.socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error);
      useAppStore.getState().setConnected(false);
      useAppStore.getState().setError(
        'Failed to connect to server. Please check if the backend is running.'
      );
    });

    // Disconnected
    this.socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
      useAppStore.getState().setConnected(false);
      
      // If disconnected due to error, show message
      if (reason === 'io server disconnect') {
        useAppStore.getState().setError('Server disconnected. Please try reconnecting.');
      }
    });

    // Reconnection attempt
    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`[Socket] Reconnection attempt ${attemptNumber}`);
    });

    // Reconnection successful
    this.socket.on('reconnect', (attemptNumber) => {
      console.log(`[Socket] Reconnected after ${attemptNumber} attempts`);
      useAppStore.getState().setConnected(true);
      useAppStore.getState().setError(null);
    });

    // Reconnection failed
    this.socket.on('reconnect_failed', () => {
      console.error('[Socket] Reconnection failed');
      useAppStore.getState().setError(
        'Failed to reconnect to server. Please refresh the page.'
      );
    });
  }

  /**
   * Disconnect from the server
   * 
   * Called when:
   * - User navigates away
   * - App is unmounting
   * - Explicit disconnect needed
   */
  disconnect(): void {
    if (this.socket) {
      console.log('[Socket] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      useAppStore.getState().setConnected(false);
    }
  }

  /**
   * Send a sentence for translation
   * 
   * FLOW EXPLANATION:
   * 1. Frontend calls this method with text: "Hello, how are you?"
   * 2. This method emits 'translate:sentence' event to backend with: { text: "Hello, how are you?", sourceLanguage: "auto" }
   * 3. Backend receives the event, translates the text, and emits 'translate:result' back
   * 4. Frontend receives 'translate:result' in setupTranslationListeners callback
   * 
   * This method:
   * - Validates the input
   * - Emits the translation request to backend
   * - Backend will process and send back result via 'translate:result' event
   * 
   * @param text - The sentence to translate
   * @param sourceLanguage - Optional source language code
   */
  sendTranslationRequest(text: string, sourceLanguage?: string): void {
    if (!this.socket?.connected) {
      console.error('[Socket] Cannot send request: not connected');
      useAppStore.getState().setError('Not connected to server');
      return;
    }

    if (!text || text.trim().length === 0) {
      console.error('[Socket] Cannot send empty text');
      return;
    }

    const trimmedText = text.trim();
    console.log(`[Socket] 📤 Sending translation request: "${trimmedText}"`);

    // Emit the translation request to backend
    // Event name: 'translate:sentence'
    // Payload: { text: string, sourceLanguage?: string }
    // Backend will receive this, translate, and emit 'translate:result' back
    this.socket.emit('translate:sentence', {
      text: trimmedText,
      sourceLanguage: sourceLanguage || 'auto',
    });
  }

  /**
   * Set up event listeners for translation results
   * 
   * This method should be called once when the app initializes.
   * It sets up listeners for:
   * - Translation results (success)
   * - Translation errors (failure)
   * 
   * The callbacks receive the sentence ID and update the sentence
   * in the store with the translation or error.
   * 
   * @param onResult - Callback when translation succeeds
   * @param onError - Callback when translation fails
   */
  setupTranslationListeners(
    onResult: (result: TranslationResult) => void,
    onError: (error: TranslationError) => void
  ): void {
    if (!this.socket) {
      console.error('[Socket] Cannot setup listeners: socket not initialized');
      return;
    }

    // Listen for translation results from backend
    // Event name: 'translate:result'
    // Payload: { originalText: string, translatedText: string, sourceLanguage: string, targetLanguage: string }
    // This is emitted by backend after translation completes
    this.socket.on('translate:result', (result: TranslationResult) => {
      console.log('[Socket] 📥 Translation result received:', {
        original: result.originalText,
        translated: result.translatedText,
        source: result.sourceLanguage,
        target: result.targetLanguage,
      });
      onResult(result);
    });

    // Listen for translation errors from backend
    // Event name: 'translate:error'
    // Payload: { error: string, originalText: string }
    // This is emitted by backend when translation fails
    this.socket.on('translate:error', (error: TranslationError) => {
      console.error('[Socket] ❌ Translation error received:', {
        error: error.error,
        originalText: error.originalText,
      });
      onError(error);
    });
  }

  /**
   * Remove translation event listeners
   * 
   * Called during cleanup to prevent memory leaks.
   */
  removeTranslationListeners(): void {
    if (this.socket) {
      this.socket.off('translate:result');
      this.socket.off('translate:error');
    }
  }

  /**
   * Check if currently connected
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

// Export singleton instance
// This ensures we only have one WebSocket connection
export const socketService = new SocketService();

