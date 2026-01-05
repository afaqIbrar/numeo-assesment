import axios, { AxiosInstance } from 'axios';
import { config } from '../config/env';
import { access } from 'fs';


export interface TranslationResult {
    originalText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: string;
    confidence?: number
}

export class TranslationError extends Error {
    constructor(
        message: string,
        public readonly originalText: string,
        public readonly cause?: Error,
    ) {
        super(message);
        this.name = 'TranslationError'
    }
}


export class TranslationService {
    private apiClient: AxiosInstance | null = null;

    constructor() {
        if (!config.useMockApi && config.openaiApiKey) {
            this.apiClient = axios.create({
                baseURL: config.translationApiUrl,
                headers: {
                    'Authorization': `Bearer ${config.openaiApiKey}`,
                    "Content-Type": 'application/json',
                },
                timeout: 10000,
            })
        }
    }


    async translate(text: string, sourceLanguage: string = config.sourceLangauge): Promise<TranslationResult> {
        if (!text || text.trim().length === 0) {
            throw new TranslationError(
                'Cannot transalte empty text',
                text
            )
        }

        const sanitizedText = text.trim();
        if (config.useMockApi || !this.apiClient) {
            return this.translateWithMock(sanitizedText, sourceLanguage)
        }
        return this.translateWithAPI(sanitizedText, sourceLanguage)
    }

    private async translateWithMock(text: string, sourceLanguage: string): Promise<TranslationResult> {
        await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 1000));
        const mockTranslation: Record<string, string> = {
            'hello': 'Hola',
            'hello, how are you?': 'Hola, ¿cómo estás?',
            'thank you': 'gracias',
            'goodbye': 'adiós',
        }
        const lowerText = text.toLowerCase();
        let translatedText: string;

        if (mockTranslation[lowerText]) {
            translatedText = mockTranslation[lowerText];
        } else {
            translatedText = `Translated: ${text}`;
        }
        console.log('TranslationService Mock Translation')
        return {
            originalText: text,
            translatedText,
            sourceLanguage: sourceLanguage === 'auto' ? 'en' : sourceLanguage,
            targetLanguage: config.targetLanguage,
            confidence: 0.85
        }
    }

    private async translateWithAPI(
        text: string,
        sourceLanguage: string
    ): Promise<TranslationResult> {
        if (!this.apiClient) {
            throw new TranslationError('API Client not initialized', text);
        }

        try {
            const response = await this.apiClient.post('', {
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'system', // remove extra space
                        content: `You are a translation assistant. Translate the following text from ${sourceLanguage} to ${config.targetLanguage}. Only return the translated text, nothing else.`
                    },
                    {
                        role: 'user',
                        content: text,
                    }
                ],
                temperature: 0.3, // fix typo
                max_tokens: 500,  // fix typo
            });

            const translatedText = response?.data?.choices?.[0]?.message?.content?.trim();
            if (!translatedText) {
                throw new TranslationError('Invalid API response format', text);
            }

            return {
                originalText: text,
                translatedText,
                sourceLanguage: sourceLanguage === 'auto' ? 'en' : sourceLanguage,
                targetLanguage: config.targetLanguage,
                confidence: 0.85,
            };
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 401) {
                    throw new TranslationError(
                        'Invalid API key. Please check your OpenAI API key',
                        text
                    );
                }
            }
            // Ensure the function always throws or returns
            throw new TranslationError('Translation failed', text, error instanceof Error ? error : new Error(String(error)));
        }
    }

    async healtCheck() : Promise<boolean> {
        try {
            await this.translate('test', 'en');
            return true;
        } catch {
            return false;
        }
    }
}

export const translationService = new TranslationService();
