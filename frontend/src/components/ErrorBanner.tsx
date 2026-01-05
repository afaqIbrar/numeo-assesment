import  { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export function ErrorBanner() {
  const error = useAppStore((state) => state.error);
  const setError = useAppStore((state) => state.setError);

  // Auto-dismiss error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [error, setError]);

  if (!error) {
    return null;
  }

  return (
    <div
      className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 flex items-center justify-between gap-4 p-4 bg-red-100 border border-red-300 rounded-xl shadow-lg max-w-[90%] w-full max-w-md animate-in slide-in-from-top-2 duration-300"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="flex items-center gap-3 flex-1">
        <span className="text-xl flex-shrink-0" aria-hidden="true">
          ⚠️
        </span>
        <span className="text-red-700 font-medium text-sm leading-relaxed">{error}</span>
      </div>
      <button
        type="button"
        className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-transparent border-none rounded text-red-700 text-xl leading-none cursor-pointer hover:bg-red-200 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
        onClick={() => setError(null)}
        aria-label="Dismiss error"
      >
        ×
      </button>
    </div>
  );
}
