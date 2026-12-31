import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import {
  POSTER_ARROW_SVG,
  POSTER_LAYOUT_JS,
  POSTER_LOGO_SVG,
  POSTER_PAW_SVG,
  POSTER_QR_SVG,
} from './poster-generated';
import { POSTER_CSS, POSTER_RUNTIME_JS } from './poster-page';
import type { PosterInput } from './poster-types';

const FONT_MODULE = require('@/assets/poster/Oswald-wght.ttf') as number;

let fontBase64Promise: Promise<string> | null = null;

async function readFontBase64(): Promise<string> {
  const asset = Asset.fromModule(FONT_MODULE);
  await asset.downloadAsync();
  if (!asset.localUri) {
    throw new Error('Poster font is unavailable');
  }
  return new File(asset.localUri).base64();
}

export function loadPosterFontBase64(): Promise<string> {
  if (!fontBase64Promise) {
    fontBase64Promise = readFontBase64().catch((error) => {
      fontBase64Promise = null;
      throw error;
    });
  }
  return fontBase64Promise;
}

function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function buildPosterHtml(input: PosterInput, fontBase64: string): string {
  const css = POSTER_CSS.replace('__POSTER_FONT__', `data:font/ttf;base64,${fontBase64}`);
  const assets = {
    paw: POSTER_PAW_SVG,
    qr: POSTER_QR_SVG,
    arrowSvg: POSTER_ARROW_SVG,
  };
  const logoUri = svgDataUri(POSTER_LOGO_SVG);

  return [
    '<!doctype html>',
    '<html lang="ru">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=793.7, initial-scale=1, maximum-scale=1, user-scalable=no">',
    `<style>${css}</style>`,
    '</head>',
    '<body>',
    '<article class="poster" aria-label="Плакат о пропаже питомца">',
    '<div class="sheet">',
    '<header class="brand-row"><div class="brand-lockup">',
    `<img class="logo" src="${logoUri}" alt="Losty">`,
    '<p class="tagline">Карта пропавших животных Алматы</p>',
    '</div></header>',
    '<h1 class="headline" id="posterTitle"></h1>',
    '<main class="poster-content" id="posterContent" data-slot="adaptive-content"></main>',
    '</div>',
    '</article>',
    `<script>window.__POSTER_DATA__=${safeJson(input)};window.__POSTER_ASSETS__=${safeJson(assets)};</script>`,
    `<script>${POSTER_LAYOUT_JS}</script>`,
    `<script>${POSTER_RUNTIME_JS}</script>`,
    '</body>',
    '</html>',
  ].join('\n');
}

export async function buildPosterHtmlForInput(input: PosterInput): Promise<string> {
  const fontBase64 = await loadPosterFontBase64();
  return buildPosterHtml(input, fontBase64);
}
