import { config } from "dotenv";
config({ path: ".env.local"});

import fs from "node:fs";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

const AUDIO_PATH = process.argv[2] ?? "scripts/samples/test-note.m4a";

function requireEnv(name: string) {
    if (!process.env[name]) {
        throw new Error(`${name} is missing from .env.local`);
    }
}

async function transcribe(path: string): Promise<string> {
    const openai = new OpenAI(); // reads OPENAI_API_KEY
    const result = await openai.audio.transcriptions.create({
        file: fs.createReadStream(path),
        model: "gpt-transcribe",
    });
    return result.text;
}

async function summarize(transcript: string): Promise<string> {
    const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY
    const message = await anthropic.messages.create({
        model: "claude-sonnet-5-5",
        max_tokens: 200,
        messages: [
            {
                role: "user",
                content: `Summarize this voice note in one sentence:\n\n${transcript}`,
            },
        ],
    });
    const block = message.content[0];
    return block.type === "text" ? block.text : "";
}

async function main() {
    requireEnv("OPENAI_API_KEY");
    requireEnv("ANTHROPIC_API_KEY");

    if (!fs.existsSync(AUDIO_PATH)) {
        throw new Error(`Audio file not found: ${AUDIO_PATH}`);
    }

    console.log("1. Transcribing", AUDIO_PATH, "...");
    const transcript = await transcribe(AUDIO_PATH);
    console.log("   Transcript:", transcript);

    console.log("2. Sending transcript to Claude...");
    const summary = await summarize(transcript);
    console.log("   Summary:", summary);

    console.log("\nBoth. APIs are working.")

}

main().catch((err) => {
    console.error("\nFailed:", err.message ?? err);
    process.exit(1);
});