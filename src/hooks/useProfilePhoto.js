import { useState } from 'react';
import { compressImageToDataUrl, readFileAsDataUrl } from '../storage.js';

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

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // avatarUrl: recorte quadrado de alta qualidade para os círculos do app.
    // avatarOriginalUrl: o arquivo exatamente como foi escolhido (vai para o IndexedDB e para o backup).
    Promise.all([compressImageToDataUrl(file, 1024, 0.92), readFileAsDataUrl(file).catch(() => '')])
      .then(([dataUrl, originalUrl]) => {
        setState((prev) => ({
          ...prev,
          profile: { ...prev.profile, avatarUrl: dataUrl, avatarOriginalUrl: originalUrl || '' }
        }));
        triggerToast('Foto de perfil salva');
      })
      .catch(() => triggerToast('Não foi possível ler a imagem'));
  };

  return { showAvatarViewer, setShowAvatarViewer, handleSaveAvatarPhoto, handleAvatarUpload };
}
