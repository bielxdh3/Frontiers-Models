import { copyFile } from 'node:fs/promises';
await copyFile(new URL('../track.json', import.meta.url), new URL('../dist/track.json', import.meta.url));
