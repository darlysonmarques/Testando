import { useState } from 'react';
import { compressImageToDataUrl } from '../storage.js';

/**
 * Foto de perfil: enviar (com compressão), visualizar e salvar a foto no aparelho.
 */
export function useProfilePhoto({ setState, state, triggerToast }) {
  const [showAvatarViewer, setShowAvatarViewer] = useState(false);

  const handleSaveAvatarPhoto = () => {
    const src = state.profile?.avatarUrl;
    if (!src) return;
    try {
      const mimeMatch = String(src).match(/^data:(image\/[a-zA-Z0-9.+-]+);/);
      const ext = mimeMatch && mimeMatch[1] ? mimeMatch[1].split('/')[1].replace('jpeg', 'jpg') : 'png';
      const link = document.createElement('a');
      link.href = src;
      link.download = `ApexPulse-Perfil.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast('Foto de perfil salva');
    } catch {
      triggerToast('Não foi possível salvar a foto');
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageToDataUrl(file, 320, 0.85)
      .then((dataUrl) => {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, avatarUrl: dataUrl }
        }));
        triggerToast('Foto de perfil salva');
      })
      .catch(() => triggerToast('Não foi possível ler a imagem'));
  };

  return { showAvatarViewer, setShowAvatarViewer, handleSaveAvatarPhoto, handleAvatarUpload };
}
