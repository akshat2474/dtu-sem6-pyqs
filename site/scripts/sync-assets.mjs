#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(siteDir, '..');
const targetFilesDir = path.join(siteDir, 'public', 'files');

const SUBJECT_DIRS = [
  'CS304n_Data_Warehousing_and_Data_Mining',
  'MG302n_Fundamentals_of_Management',
  'IT308_Pattern_Recognition_and_Applications',
  'HU308_Mathematical_Economics',
  'HU328_Theatre_and_Stagecraft',
];

const DEPLOY_SUBDIRS = ['combined', 'solutions'];

function syncDeployablePdfs() {
  fs.rmSync(targetFilesDir, { recursive: true, force: true });
  fs.mkdirSync(targetFilesDir, { recursive: true });

  let count = 0;
  for (const folder of SUBJECT_DIRS) {
    for (const sub of DEPLOY_SUBDIRS) {
      const src = path.join(rootDir, folder, sub);
      if (!fs.existsSync(src)) continue;
      const dst = path.join(targetFilesDir, folder, sub);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.cpSync(src, dst, { recursive: true });
      count += fs.readdirSync(dst).filter((f) => f.endsWith('.pdf')).length;
    }
  }
  console.log(`[sync-assets] Synced ${count} combined OCR + solution PDFs into public/files`);
}

syncDeployablePdfs();
