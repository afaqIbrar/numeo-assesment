
import { useAppStore } from '../store/useAppStore';
import type { Sentence } from '../types';

function SentenceItem({ sentence }: { sentence: Sentence }) {
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusInfo = () => {
    switch (sentence.status) {
      case 'pending':
        return { icon: '⏳', color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-200' };
      case 'translating':
        return { icon: '🔄', color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-300' };
      case 'translated':
        return { icon: '✅', color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-300' };
      case 'error':
        return { icon: '❌', color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-300' };
      default:
        return { icon: '⏳', color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-200' };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <div className={`flex gap-4 p-4 ${statusInfo.bg} border ${statusInfo.border} rounded-xl transition-all hover:shadow-md animate-in slide-in-from-top-2 duration-300`}>
      {/* Status indicator */}
      <div className="flex-shrink-0 pt-1">
        <span className={`text-xl ${sentence.status === 'translating' ? 'animate-spin' : ''}`}>
          {statusInfo.icon}
        </span>
      </div>

      {/* Sentence content */}
      <div className="flex-1 flex flex-col gap-3">
        {/* Original text */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Original:</span>
          <p className="text-base text-gray-900 break-words mt-1">{sentence.text}</p>
        </div>

        {/* Translated text */}
        {sentence.translatedText && (
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Translated:</span>
            <p className="text-base text-green-600 font-medium break-words mt-1">
              {sentence.translatedText}
            </p>
          </div>
        )}

        {/* Error message */}
        {sentence.error && (
          <div className="p-2 bg-red-100 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{sentence.error}</p>
          </div>
        )}

        {/* Timestamp */}
        <div className="text-xs text-gray-400 mt-1">
          {formatTime(sentence.timestamp)}
        </div>
      </div>
    </div>
  );
}

export function SentenceList() {
  const sentences = useAppStore((state) => state.sentences);
  const clearSentences = useAppStore((state) => state.clearSentences);

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center px-6 py-4 bg-gray-50 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">
          Translations ({sentences.length})
        </h2>
        {sentences.length > 0 && (
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:text-red-600 hover:border-red-400 hover:bg-red-50 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            onClick={clearSentences}
            aria-label="Clear all sentences"
          >
            Clear
          </button>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite" aria-atomic="false">
        {sentences.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-gray-400">
            <div className="text-5xl mb-4 opacity-50">🎤</div>
            <p className="text-base leading-relaxed">
              No sentences captured yet.
              <br />
              Start recording to see translations here.
            </p>
          </div>
        ) : (
          sentences.map((sentence) => (
            <SentenceItem key={sentence.id} sentence={sentence} />
          ))
        )}
      </div>
    </div>
  );
}
