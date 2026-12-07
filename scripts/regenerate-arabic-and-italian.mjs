import { execSync } from 'child_process';

console.log('=== Starting Regeneration of Arabic and Italian Voices ===\n');

console.log('--- Step 1: Regenerating Arabic Voices ---');
execSync('node scripts/generate-arabic-voices.mjs', { stdio: 'inherit' });

console.log('\n--- Step 2: Regenerating Italian Voices ---');
execSync('node scripts/generate-italian-voices.mjs', { stdio: 'inherit' });

console.log('\n=== Both Arabic and Italian Voices have been successfully regenerated! ===');
