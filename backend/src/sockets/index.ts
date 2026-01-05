import { Socket } from "socket.io";
import { registerTranslationHandlers } from "./handlers/translationHandler";
import { registerConnectionHandlers } from "./handlers/connectionHandler";


export function registerAllHandlers(socket : Socket) : void {
    console.log(`Socket Client Connected: ${socket.id}`)
    registerConnectionHandlers(socket);
    registerTranslationHandlers(socket);
}