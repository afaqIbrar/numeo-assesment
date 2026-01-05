/**
 * Recording Button Component
 * 
 * This component provides the main interface for starting/stopping voice recording.
 * 
 * Features:
 * - Visual feedback for recording state
 * - Accessible button with proper ARIA labels
 * - Disabled state when not connected to backend
 * - Clear visual indicators (recording animation)
 */

import { useAppStore } from '../store/useAppStore';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';

export function RecordingButton() {
  const { startRecording, stopRecording, isRecording } = useVoiceRecorder();
  const isConnected = useAppStore((state) => state.isConnected);
  const recordingState = useAppStore((state) => state.recordingState);

  const handleClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const getButtonState = () => {
    if (!isConnected) {
      return {
        text: 'Connecting...',
        className: 'bg-gray-400 cursor-not-allowed opacity-60',
        disabled: true,
      };
    }

    if (recordingState === 'recording') {
      return {
        text: 'Stop Recording',
        className: 'bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 shadow-lg shadow-pink-500/40 animate-pulse',
        disabled: false,
      };
    }

    if (recordingState === 'processing') {
      return {
        text: 'Processing...',
        className: 'bg-gradient-to-r from-blue-400 to-cyan-400 cursor-wait',
        disabled: true,
      };
    }

    return {
      text: 'Start Recording',
      className: 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 shadow-lg shadow-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/50 hover:-translate-y-0.5 active:translate-y-0',
      disabled: false,
    };
  };

  const buttonState = getButtonState();

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        className={`${buttonState.className} flex items-center justify-center gap-3 px-8 py-4 text-lg font-semibold text-white rounded-xl transition-all duration-200 min-w-[200px] relative overflow-hidden focus:outline-none focus:ring-4 focus:ring-white/50`}
        onClick={handleClick}
        disabled={buttonState.disabled}
        aria-label={buttonState.text}
        aria-pressed={isRecording}
      >
        {/* Recording indicator */}
        {isRecording && (
          <span className="absolute left-4 flex items-center">
            <span className="w-3 h-3 bg-white rounded-full animate-ping"></span>
          </span>
        )}
        
        {/* Microphone icon */}
        <svg
          className="w-6 h-6 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
          />
        </svg>
        
        <span>{buttonState.text}</span>
      </button>
      
      {/* Connection status */}
      <div className="flex items-center gap-2 text-sm text-gray-300">
        <span
          className={`w-2 h-2 rounded-full transition-colors ${
            isConnected ? 'bg-green-400 shadow-lg shadow-green-400/50' : 'bg-red-500'
          }`}
          aria-hidden="true"
        ></span>
        <span className="font-medium">
          {isConnected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
    </div>
  );
}
