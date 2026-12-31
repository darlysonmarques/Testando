// Envia o arquivo ao Android em pedaços de 1 MB, sem montar o vídeo inteiro em base64 na memória.
const CHUNK = 1024 * 1024;

const toBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

export const shareNativeFile = async (plugin, blob, { filename, text }) => {
  for (let start = 0; start < blob.size; start += CHUNK) {
    const data = await toBase64(blob.slice(start, start + CHUNK));
    await plugin.writeShareChunk({ filename, data, first: start === 0 });
  }
  await plugin.shareWorkoutImage({ filename, text, mimeType: blob.type, fromFile: true });
};
