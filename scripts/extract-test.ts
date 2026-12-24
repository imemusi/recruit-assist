// Load keys before anything uses them
import { config } from "dotenv";
config({ path: ".env.local"});

import fs from "node:fs";
import path from "node:path";
import { transcribe, extractContact, AUDIO_EXTENSIONS, MAX_AUDIO_BYTES } from "../lib/ai";

//const audioPath = process.argv[2] ?? "scripts/samples/test-note.m4a";
const inputPath = process.argv[2] ?? "scripts/samples/test-note.txt";

// swap a file's extension: note.m4a -> note.json
const withExt = (p: string, ext: string) => p.replace(/\.[^.]+$/, ext);



// Fail early on bad audio files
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
// Reuse a saved .txt. or transcribe audio and save it
async function getTranscript(filePath: string): Promise<string> {
    if (filePath.endsWith(".txt")) return fs.readFileSync(filePath, "utf8").trim();

    checkAudioFile(filePath);
    const transcript = await transcribe(fs.createReadStream(filePath));
    fs.writeFileSync(withExt(filePath, ".txt"), transcript + "\n");
    return transcript;
}

async function main(){
    if (!fs.existsSync(inputPath)) throw new Error(`File not found: ${inputPath}`);
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is missing from .env.local");

    const  transcript = await getTranscript(inputPath);
    console.log("Transcript:\n" + transcript + "\n");

    //Time the extraction
    const start = Date.now();
    const contact = await extractContact(transcript);
    const seconds = ((Date.now() - start)/ 1000).toFixed(1);

  // save the contact next to the input
    const outPath = withExt(inputPath, ".json");
    fs.writeFileSync(outPath, JSON.stringify(contact, null, 2) + "\n");

    console.log("Contact:\n" + JSON.stringify(contact, null,2));
    if (contact.needs_review.length > 0){
        console.log(`\nCheck these fields: ${contact.needs_review.join(", ")}`);
    }
    console.log(`\nExtraction took ${seconds}s . saved to ${outPath}`);

}

main().catch((err) => {
    console.error("\nFailed:", err.message ?? err);
    process.exit(1);
});