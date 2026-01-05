import {Socket} from 'socket.io';

export function registerConnectionHandlers(socket: Socket): void {
    socket.on('disconnect', (reason:string) => {
        console.log(`Socket Client Disconnect: ${socket.id}, reason: ${reason}`);
    })
    socket.on('error', (error:Error) => {
        console.error(`Socket Client Error: ${socket.id}, error: ${error}`);
    })
}