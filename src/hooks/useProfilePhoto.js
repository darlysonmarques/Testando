import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { readFileAsDataUrl } from '../storage.js';
import { getTodayKey } from '../utils/dates.js';
import { buildAvatarFileName, parseImageDataUrl } from '../utils/avatarFile.js';

/**
 * Foto de perfil: enviar (com compressão), visualizar e salvar a foto no aparelho (arquivo + folha de compartilhar no Android).
 */
export function useProfilePhoto({ setState, state, triggerToast }) {
  const [showAvatarViewer, setShowAvatarViewer] = useState(false);

  const handleSaveAvatarPhoto = async () => {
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

  const handleAvatarUpload = (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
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
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        avatarUrl: dataUrl,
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
      profile: { ...prev.profile, avatarUrl: crop.src, avatarOriginalUrl: crop.src }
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
