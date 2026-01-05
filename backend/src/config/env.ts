import dotenv from 'dotenv';
import { readSync } from 'fs';
import { get } from 'http';

dotenv.config();


function getRequiredEnv(key: string): string {
    const value = process.env[key];
    if(!value) {
        throw new Error(`Environment variable ${key} is not set`);
    }
    return value;
}

function getOptionalEnv(key: string, defaultValue: string): string {
    return process.env[key] || defaultValue;
}

function getBooleanEnv(key: string, defaultValue: boolean) : boolean {
    const value = process.env[key];
    if(!value) return defaultValue;
    return value.toLocaleLowerCase() === 'true' || value === '1';
}

export const config = {
    port: parseInt(getOptionalEnv('PORT', '3001'),10),
    corsOrigin: getOptionalEnv('CORS_ORIGIN', 'http://localhost:3000'),
    useMockApi: getBooleanEnv('USE_MOCK_API', true),
    openaiApiKey: getOptionalEnv('OPENAI_API_KEY',''),
    translationApiUrl: getOptionalEnv('TRANSALTION_API_URL','https://api/openai.com/v1/chat/completion'),
    targetLanguage: getOptionalEnv('TARGET_LANGUAGE','en'),
    sourceLangauge: getOptionalEnv('SOURCE_LANGUAGE','auto'),
} as const;


export function validateConfig(): void {
    if(config.port < 1 || config.port > 65535) {
        throw new Error(`Invalid Port : ${config.port}. Must be between 1 and 65535`)
    }
    if(!config.useMockApi && !config.openaiApiKey) {
        console.warn('Warning: Use mock api is false but open ai is not set falling back to mock api')
    }
}

validateConfig();