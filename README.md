# Voice Translation App

A real-time voice translation application that captures speech, converts it to text, and translates it to a target language. The app uses WebSockets for real-time communication between the frontend and backend.

## Features

- 🎤 **Voice Recording**: Record audio directly from your browser
- 🔄 **Real-time Translation**: Get instant translations as you speak
- 📝 **Sentence History**: View all captured sentences and their translations
- ⚡ **WebSocket Communication**: Fast, bidirectional communication between client and server
- 🎨 **Modern UI**: Clean, responsive interface built with React and Tailwind CSS

## Tech Stack

### Backend
- **Node.js** with **Express** - Web server
- **Socket.IO** - Real-time WebSocket communication
- **TypeScript** - Type-safe development
- **OpenAI API** (optional) - Translation service, with mock fallback

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Socket.IO Client** - WebSocket client
- **Zustand** - State management
- **Tailwind CSS** - Styling

## Prerequisites

Before you begin, make sure you have the following installed:
- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)

## Installation

1. **Clone the repository** (if you haven't already)
   ```bash
   git clone <repository-url>
   cd numeo-coding-challenge
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

## Configuration

### Backend Environment Variables

Create a `.env` file in the `backend` directory (optional - defaults are provided):

```env
PORT=3001
CORS_ORIGIN=http://localhost:3000
USE_MOCK_API=true
OPENAI_API_KEY=your-api-key-here
TRANSALTION_API_URL=https://api.openai.com/v1/chat/completions
TARGET_LANGUAGE=es
SOURCE_LANGUAGE=auto
```

**Environment Variables Explained:**
- `PORT` - Backend server port (default: 3001)
- `CORS_ORIGIN` - Frontend URL for CORS (default: http://localhost:3000)
- `USE_MOCK_API` - Set to `false` to use OpenAI API, `true` for mock translations (default: true)
- `OPENAI_API_KEY` - Your OpenAI API key (required if `USE_MOCK_API=false`)
- `TRANSALTION_API_URL` - OpenAI API endpoint (default: https://api.openai.com/v1/chat/completions)
- `TARGET_LANGUAGE` - Target language code for translations (default: en)
- `SOURCE_LANGUAGE` - Source language code, use 'auto' for auto-detection (default: auto)

**Note:** The app works out of the box with mock translations. To use real OpenAI translations, set `USE_MOCK_API=false` and provide a valid `OPENAI_API_KEY`.

## Running the Application

You'll need to run both the backend and frontend servers.

### Start the Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Run in development mode:
   ```bash
   npm run dev
   ```

   Or run in production mode:
   ```bash
   npm run build
   npm start
   ```

   The backend will start on `http://localhost:3001` (or your configured PORT).

3. Check the health endpoint:
   ```bash
   curl http://localhost:3001/health
   ```

### Start the Frontend

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Run in development mode:
   ```bash
   npm run dev
   ```

   The frontend will start on `http://localhost:3000` (or the next available port).

3. Open your browser and navigate to the URL shown in the terminal (usually `http://localhost:3000`)

## How It Works

1. **Recording**: Click the record button in the frontend to start capturing audio
2. **Speech Recognition**: The browser's Web Speech API converts audio to text
3. **WebSocket Communication**: The transcribed text is sent to the backend via WebSocket
4. **Translation**: The backend translates the text using either OpenAI API or mock translation
5. **Real-time Updates**: Translated results are sent back to the frontend and displayed in real-time
6. **History**: All sentences are stored in the app state and displayed in a scrollable list

## Project Structure

```
numeo-coding-challenge/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── service/          # Translation service
│   │   ├── sockets/          # WebSocket handlers
│   │   └── server.ts         # Express server entry point
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── components/       # React components
    │   ├── hooks/            # Custom React hooks
    │   ├── services/         # API and socket services
    │   ├── store/            # Zustand state management
    │   ├── types/            # TypeScript type definitions
    │   └── App.tsx           # Main app component
    ├── package.json
    └── vite.config.ts
```

## Development

### Backend Scripts
- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Run production build

### Frontend Scripts
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run type-check` - Type check without building

## Troubleshooting

**Backend won't start:**
- Check that port 3001 (or your configured PORT) is not already in use
- Verify Node.js version is 18 or higher
- Check that all dependencies are installed (`npm install`)

**Frontend can't connect to backend:**
- Ensure backend is running
- Check that `CORS_ORIGIN` in backend matches your frontend URL
- Verify WebSocket connection in browser console

**Translations not working:**
- If using OpenAI API, verify your API key is correct
- Check backend logs for error messages
- Try setting `USE_MOCK_API=true` to test with mock translations

**Microphone not working:**
- Grant microphone permissions in your browser
- Check browser console for errors
- Ensure you're using HTTPS or localhost (required for microphone access)

## License

ISC

