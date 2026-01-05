import { Socket } from "socket.io";
import { translationService, TranslationError } from "../../service/translationService";

export interface TranslationRequest {
    text: string,
    sourceLanguage?: string
}


export function registerTranslationHandlers( socket:Socket) : void {
    socket.on('translate:sentence', async (data: TranslationRequest) => {
        try{
            if(!data || typeof data.text !== 'string') {
                socket.emit('translation:error', {
                    error: 'Invalid request. Expected {text: string}',
                    originalText: data?.text || ''
                })
                return;
            }

            console.log(`Socket ${socket.id} translating: ${data.text}`);
            const result = await translationService.translate(data.text,data.sourceLanguage);
            socket.emit('translate:result', result);
        } catch (error){
            if(error instanceof TranslationError) {
                socket.emit('translation:error', {
                    error: error.message,
                    originalText: error?.originalText || ''
                })
            } else {
                console.error('[Socket Error Unexpected. Error]', error);
                socket.emit('translation:error', {
                    error: 'An unexpected Error occured',
                    originalText: data?.text || ''
                })
            }
        }
    })
}