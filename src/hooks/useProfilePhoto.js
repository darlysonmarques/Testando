import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { readFileAsDataUrl } from '../storage.js';
import { getTodayKey } from '../utils/dates.js';
import { buildAvatarFileName, parseImageDataUrl } from '../utils/avatarFile.js';
import { deleteAvatarVideo, loadAvatarVideo, readVideoPoster, saveAvatarVideo, videoExtension } from '../utils/avatarVideo.js';

/**
 * Foto de perfil: enviar (com compressão), visualizar e salvar a foto no aparelho (arquivo + folha de compartilhar no Android).
 */
export function useProfilePhoto({ setState, state, triggerToast }) {
  const [showAvatarViewer, setShowAvatarViewer] = useState(false);

  const saveVideoFile = async (blob) => {
    const fileName = buildAvatarFileName(videoExtension(blob.type), getTodayKey());
    try {
      if (Capacitor.isNativePlatform()) {
        // Grava em partes: um vídeo grande inteiro em base64 pode estourar a memória.
        const PART = 3 * 1024 * 1024;
        for (let from = 0; from < blob.size; from += PART) {
          const data = (await readFileAsDataUrl(blob.slice(from, from + PART))).split(',').pop();
          const args = { path: fileName, data, directory: Directory.Cache };
          if (from === 0) await Filesystem.writeFile(args);
          else await Filesystem.appendFile(args);
        }
        const written = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        await Share.share({ title: 'Vídeo de perfil', url: written.uri, dialogTitle: 'Salvar vídeo' });
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      triggerToast('Vídeo de perfil salvo');
    } catch (e) {
      if (/cancel/i.test(String(e?.message || e))) return;
      triggerToast('Não foi possível salvar o vídeo');
    }
  };

  const handleSaveAvatarPhoto = async () => {
    const videoId = state.profile?.avatarVideo?.id;
    if (videoId) {
      const blob = await loadAvatarVideo(videoId).catch(() => null);
      if (blob) {
        await saveVideoFile(blob);
        return;
      }
    }
    // Salva o arquivo original (máxima qualidade) quando existir; senão a versão de exibição.
    const src = state.profile?.avatarOriginalUrl || state.profile?.avatarUrl;
    if (!src) return;
    const img = parseImageDataUrl(src);
    const ext = img ? img.ext : 'png';
    const fileName = buildAvatarFileName(ext, getTodayKey());

    // App Android: o WebView ignora links de download (o toast dizia "salva" sem gravar nada).
    // Grava um arquivo de verdade e abre a folha de compartilhar do sistema (Salvar em Arquivos,
    // Drive, Galeria, WhatsApp...), o mesmo caminho do backup.
    if (Capacitor.isNativePlatform() && img) {
      try {
        const written = await Filesystem.writeFile({
          path: fileName,
          data: img.base64,
          directory: Directory.Cache
        });
        await Share.share({ title: 'Foto de perfil', url: written.uri, dialogTitle: 'Salvar foto' });
      } catch (e) {
        const msg = String((e && e.message) || e || '');
        if (/cancel/i.test(msg)) return; // fechou a folha sem escolher
        triggerToast('Não foi possível salvar a foto');
      }
      return;
    }

    // Navegador (PWA/desktop): download comum.
    try {
      const link = document.createElement('a');
      link.href = src;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast('Foto de perfil salva');
    } catch {
      triggerToast('Não foi possível salvar a foto');
    }
  };

  // Editor de recorte: { src, fresh }. `fresh` = foto recém-escolhida (o original ainda será guardado);
  // sem `fresh` = reajuste do original já guardado.
  const [avatarCrop, setAvatarCrop] = useState(null);

  const saveNewVideo = async (file) => {
    try {
      const poster = await readVideoPoster(file);
      const id = `v-${Date.now()}`;
      await saveAvatarVideo(id, file).catch(() => { throw new Error('Não foi possível guardar o vídeo'); });
      const oldId = state.profile?.avatarVideo?.id;
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, avatarUrl: poster, avatarOriginalUrl: '', avatarVideo: { id } }
      }));
      deleteAvatarVideo(oldId);
      triggerToast('Vídeo de perfil salvo');
    } catch (e) {
      triggerToast(e.message);
    }
  };

  const handleAvatarUpload = (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.type.startsWith('video/')) {
      input.value = '';
      saveNewVideo(file);
      return;
    }
    readFileAsDataUrl(file)
      .then((src) => setAvatarCrop({ src, fresh: true }))
      .catch(() => triggerToast('Não foi possível ler a imagem'))
      .finally(() => {
        try {
          input.value = ''; // permite escolher o mesmo arquivo de novo
        } catch (_) {
          /* ignora */
        }
      });
  };

  const handleAvatarReadjust = () => {
    const src = state.profile?.avatarOriginalUrl;
    if (src) setAvatarCrop({ src, fresh: false });
  };

  const handleAvatarCropClose = () => setAvatarCrop(null);

  // Salva o recorte (avatarUrl) e, em foto nova, o arquivo original sem recompressão (avatarOriginalUrl).
  const handleAvatarCropConfirm = (dataUrl) => {
    const crop = avatarCrop;
    if (!crop || !dataUrl) return;
    if (crop.fresh) deleteAvatarVideo(state.profile?.avatarVideo?.id);
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        avatarUrl: dataUrl,
        avatarVideo: null,
        avatarOriginalUrl: crop.fresh ? crop.src : prev.profile?.avatarOriginalUrl || ''
      }
    }));
    setAvatarCrop(null);
    triggerToast('Foto de perfil salva');
  };

  // Formato que o navegador não decodifica (ex.: HEIC): guarda o arquivo como veio, sem recorte.
  const handleAvatarCropLoadError = () => {
    const crop = avatarCrop;
    setAvatarCrop(null);
    if (!crop || !crop.fresh) {
      triggerToast('Não foi possível abrir a foto para ajustar');
      return;
    }
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, avatarUrl: crop.src, avatarOriginalUrl: crop.src, avatarVideo: null }
    }));
    triggerToast('Formato sem editor: foto salva como veio');
  };

  return {
    showAvatarViewer,
    setShowAvatarViewer,
    handleSaveAvatarPhoto,
    handleAvatarUpload,
    avatarCrop,
    handleAvatarReadjust,
    handleAvatarCropClose,
    handleAvatarCropConfirm,
    handleAvatarCropLoadError
  };
}
