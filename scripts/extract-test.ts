import { config } from "dotenv";
config({ path: ".env.local"});

import fs from "node:fs";
import path from "node:path";
import { transcribe, AUDIO_EXTENSIONS, MAX_AUDIO_BYTES } from "../lib/ai";

const audioPath = process.argv[2] ?? "scripts/samples/test-note.m4a";

function checkAudioFile(filePath: string){
    if (!process.env.OPENAI_API_KEY){
        throw new Error("OPENAI_API_KEY is missing from .env.local");
    }
    if (!fs.existsSync(filePath)) {
        throw new Error(`Audio file not found: ${filePath}`);
    }
    const ext = path.extname(filePath).slice(1).toLowerCase();
    if (!AUDIO_EXTENSIONS.includes(ext)) {
        throw new Error(`Unsupported format .${ext}. Use one of: ${AUDIO_EXTENSIONS.join(", ")}`);
    }
    const { size } = fs.statSync(filePath);
    if (size > MAX_AUDIO_BYTES) {
        throw new Error(`File is ${(size / 1024 /1024).toFixed(1)} MB; the limit is 25 MB`);
    }
}

async function main(){
    checkAudioFile(audioPath);

    console.log("Transcribing", audioPath, "...\n");
    const start = Date.now();
    const transcript = await transcribe(fs.createReadStream(audioPath));
    const seconds = ((Date.now() - start)/ 1000).toFixed(1);

    // save next to the audio: test-note.m4a -> test-note.txt
    const outPath = audioPath.replace(/\.[^.]+$/, ".txt");
    fs.writeFileSync(outPath, transcript + "\n");

    console.log(transcript);
    console.log(`\nTook ${seconds}s · ${transcript.split(/\s+/).length} words · saved to ${outPath}`);
}

main().catch((err) => {
    console.error("\nFailed:", err.message ?? err);
    process.exit(1);
});