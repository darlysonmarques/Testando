// Vídeo de perfil: o arquivo fica no IndexedDB, fora do estado e do backup.
// No estado vão só a capa (profile.avatarUrl) e a referência (profile.avatarVideo).
export const MAX_VIDEO_SECONDS = 15;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const STORE = 'video';

const run = async (mode, fn) => {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('axion_avatar_video', 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

export const saveAvatarVideo = (id, blob) => run('readwrite', (s) => s.put(blob, id));
export const loadAvatarVideo = (id) => run('readonly', (s) => s.get(id));
export const deleteAvatarVideo = (id) => (id ? run('readwrite', (s) => s.delete(id)).catch(() => {}) : Promise.resolve());

export const videoExtension = (type) => (String(type).includes('webm') ? 'webm' : String(type).includes('quicktime') ? 'mov' : 'mp4');

/** Valida a duração e devolve a capa (quadro inicial, quadrado, JPEG). Rejeita com a mensagem para o usuário. */
export const readVideoPoster = (file) => new Promise((resolve, reject) => {
  if (file.size > MAX_VIDEO_BYTES) {
    reject(new Error('Vídeo grande demais: o limite é 100 MB'));
    return;
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  let timer = 0;
  const finish = (action, value) => {
    clearTimeout(timer);
    video.onloadedmetadata = video.onseeked = video.onerror = null;
    URL.revokeObjectURL(url);
    action(value);
  };
  const fail = (msg) => finish(reject, new Error(msg));
  timer = setTimeout(() => fail('Não foi possível abrir o vídeo'), 10000);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.onerror = () => fail('Formato de vídeo não suportado');
  video.onloadedmetadata = () => {
    // Meio segundo de folga: a câmera costuma gravar um pouco além do tempo marcado.
    if (Number.isFinite(video.duration) && video.duration > MAX_VIDEO_SECONDS + 0.5) {
      fail('Vídeo longo demais: o limite é 15 segundos');
      return;
    }
    video.currentTime = Math.min(0.1, (video.duration || 1) / 2);
  };
  video.onseeked = () => {
    const side = Math.min(video.videoWidth, video.videoHeight);
    if (!side) {
      fail('Formato de vídeo não suportado');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(320, side);
    canvas.getContext('2d').drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    finish(resolve, canvas.toDataURL('image/jpeg', 0.85));
  };
  video.src = url;
});
