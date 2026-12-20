/**
 * Lê uma imagem em data URL base64 ("data:image/jpeg;base64,...") e devolve
 * { mime, ext, base64 } para gravar um arquivo de verdade. Devolve null se não for
 * uma imagem em base64 (nesse caso o chamador usa outro caminho).
 */
export const parseImageDataUrl = (src) => {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(String(src || ''));
  if (!m) return null;
  const mime = m[1].toLowerCase();
  const sub = mime.split('/')[1].replace('jpeg', 'jpg').replace(/\+.*$/, '');
  return { mime, ext: sub || 'png', base64: m[2].replace(/\s+/g, '') };
};

/** Nome do arquivo salvo: Axion-Perfil-AAAAMMDD.ext (a data evita sobrescrever versões antigas). */
export const buildAvatarFileName = (ext, dateKey) =>
  `Axion-Perfil-${String(dateKey || '').replace(/-/g, '') || 'foto'}.${ext || 'png'}`;
