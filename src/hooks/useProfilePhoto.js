import { useState } from 'react';
import { readFileAsDataUrl } from '../storage.js';

/**
 * Foto de perfil: enviar (com compressão), visualizar e salvar a foto no aparelho.
 */
export function useProfilePhoto({ setState, state, triggerToast }) {
  const [showAvatarViewer, setShowAvatarViewer] = useState(false);

  const handleSaveAvatarPhoto = () => {
    // Salva o arquivo original (máxima qualidade) quando existir; senão a versão de exibição.
    const src = state.profile?.avatarOriginalUrl || state.profile?.avatarUrl;
    if (!src) return;
    try {
      const mimeMatch = String(src).match(/^data:(image\/[a-zA-Z0-9.+-]+);/);
      const ext = mimeMatch && mimeMatch[1] ? mimeMatch[1].split('/')[1].replace('jpeg', 'jpg') : 'png';
      const link = document.createElement('a');
      link.href = src;
      link.download = `Axion-Perfil.${ext}`;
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
