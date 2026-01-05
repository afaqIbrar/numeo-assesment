import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { config } from './config/env';
import { createServer } from 'http';
import { translationService } from './service/translationService';
import { registerAllHandlers } from './sockets';


const app = express();

const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin:config.corsOrigin,
        methods: ["GET", 'POST'],
        credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
})

app.use(cors({
    origin: config.corsOrigin,
    credentials:true,
}));

app.use(express.json());
app.get('/health', async(req, res) => {
    try{
        const isHealthy = await translationService.healtCheck();
        res.status(isHealthy ? 200 : 503).json({
            status: isHealthy ? "healthy" : "unhealthy",
            timestamp: new Date().toISOString(),
            service: "voice-translation-service",
        })
    } catch (error) {
        res.status(503).json({
            status:'unhealthy',
            timestamp: new Date().toISOString(),
            error: error instanceof Error ? error.message : "Unknown error",
        })
    }
})


io.on('connection', (socket) => {
    // write code for configure
    registerAllHandlers(socket)
})

const PORT = config.port;

httpServer.listen(PORT, () => {
    console.log('Voice Transation Backend Serve');
    console.log(`Health Check http://localhost:${PORT}/health`);
});

process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down properly');
    httpServer.close(()=> {
        console.log('server closed');
        process.exit(0);
    });
})
process.on('SIGINT', () => {
        console.log('SIGINT received, shutting down properly');
httpServer.close(()=> {
        console.log('server closed');
        process.exit(0);
    });
})

