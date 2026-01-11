import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export async function GET( req: Request) {
    
    const data = await readFile("src/assets/words/words.json");
    const words = JSON.parse(data.toString())["wordsUnlocked"]
    return NextResponse.json({words: words})
}