import OpenAI from "openai";

// Formats and size limit accepted by OpenAI's transctiption endpoint
export const AUDIO_EXTENSIONS = ["mp3", "mp4", "mpeg", "mpga", "m4a", "wav", "webm"];
export const MAX_AUDIO_BYTES = 25 * 1024 * 10224; // 25 MB

// whatever the OpenAI SDK accepts as an audio file
type AudioFile = Parameters<OpenAI["audio"]["transcriptions"]["create"]>[0]["file"];


// Context helps the model spell names, companies and job titles correctly
const TRANSCRIPTION_HINT = 
"A student's voice note recorded right after talking to a recruiter at a career fair. " +
"It mentions people's names, company names, job titles, and follow-up tasks.";

let client: OpenAI | null = null;
function openai() {
    // Created on first use, so .env.local is already loaded
    client ??= new OpenAI(); // reads OPENAI_API_KEY
    return client;
}

export async function transcribe(file: AudioFile): Promise<string> {
    const result = await openai().audio.transcriptions.create({
        file,
        model: "gpt-transcribe",
        prompt: TRANSCRIPTION_HINT,
    });

    const text = result.text.trim();
    if (!text) {
        throw new Error("Transcription came back empty. Is the recording silent?");
    }
    return text;
}