import assert from 'node:assert/strict';
import { buildAvatarFileName, parseImageDataUrl } from '../src/utils/avatarFile.js';

assert.deepEqual(parseImageDataUrl('data:image/jpeg;base64,/9j/4AAQ'), { mime: 'image/jpeg', ext: 'jpg', base64: '/9j/4AAQ' });
assert.deepEqual(parseImageDataUrl('data:image/png;base64,iVBOR=='), { mime: 'image/png', ext: 'png', base64: 'iVBOR==' });
assert.equal(parseImageDataUrl('data:image/svg+xml;base64,PHN2Zw==').ext, 'svg');
assert.equal(parseImageDataUrl('data:image/webp;base64,UklG\nRg==').base64, 'UklGRg==', 'remove quebras de linha');

// o que não é imagem em base64 cai no caminho alternativo
assert.equal(parseImageDataUrl(''), null);
assert.equal(parseImageDataUrl(undefined), null);
assert.equal(parseImageDataUrl('data:text/plain;base64,QUJD'), null);
assert.equal(parseImageDataUrl('data:image/png,%89PNG'), null);
assert.equal(parseImageDataUrl('https://exemplo.com/a.png'), null);

assert.equal(buildAvatarFileName('jpg', '2026-12-19'), 'Axion-Perfil-20261219.jpg');
assert.equal(buildAvatarFileName('', ''), 'Axion-Perfil-foto.png');

console.log('avatar-file.test.mjs OK');
