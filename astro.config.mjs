import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import { buildSettings } from './src/lib/build-settings.js';
if(fs.existsSync('.env')&&typeof process.loadEnvFile==='function')process.loadEnvFile('.env');
const {site,base}=buildSettings();
export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
});
