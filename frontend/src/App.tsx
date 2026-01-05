/**
 * Main App Component
 * 
 * This is the root component of the application.
 * 
 * Architecture:
 * - Uses custom hooks for business logic (useSocketConnection)
 * - Uses layout components for structure (MainLayout, Header, Footer)
 * - Uses feature components for functionality (RecordingButton, SentenceList)
 * - Clean separation of concerns
 * 
 * Why this structure:
 * - App.tsx is now clean and focused
 * - Business logic is in hooks
 * - UI structure is in layout components
 * - Easy to test and maintain
 */

import { useSocketConnection } from './hooks/useSocketConnection';
import { MainLayout } from './components/layout/MainLayout';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { RecordingButton } from './components/RecordingButton';
import { SentenceList } from './components/SentenceList';
import { ErrorBanner } from './components/ErrorBanner';

/**
 * Main App Component
 * 
 * Responsibilities:
 * - Initialize WebSocket connection (via useSocketConnection hook)
 * - Render application layout and components
 * - Display error banner when needed
 */
function App() {
  // Initialize WebSocket connection and event listeners
  // This hook handles all socket-related logic
  useSocketConnection();

  return (
    <MainLayout>
      {/* Error banner (shown at top when errors occur) */}
      <ErrorBanner />

      {/* Header */}
      <Header />

      {/* Main content area */}
      <main className="flex-1 flex flex-col gap-8">
        {/* Recording controls */}
        <section className="flex justify-center items-center p-8 bg-white rounded-2xl shadow-lg">
          <RecordingButton />
        </section>

        {/* Translation results */}
        <section className="flex-1 min-h-[400px] flex flex-col">
          <SentenceList />
        </section>
      </main>

      {/* Footer */}
      <Footer />
    </MainLayout>
  );
}

export default App;
