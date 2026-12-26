import { useEffect, useRef, useState } from 'react';
import { loadAvatarVideo } from '../utils/avatarVideo.js';

/** URL do vídeo de perfil, ou '' se não há vídeo neste aparelho (ex.: restaurado de um backup). */
export function useAvatarVideoUrl(id) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    let created = '';
    setUrl('');
    if (id) {
      loadAvatarVideo(id).then((blob) => {
        if (!alive || !blob) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      }).catch(() => {});
    }
    return () => {
      alive = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [id]);
  return url;
}

/** Foto de perfil ou vídeo em loop e sem som. A foto (capa) aparece enquanto o vídeo não carrega. */
export default function AvatarMedia({ profile, alt, className }) {
  const url = useAvatarVideoUrl(profile.avatarVideo?.id);
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return undefined;
    const sync = () => {
      if (document.hidden) video.pause();
      else video.play()?.catch(() => {});
    };
    video.muted = true;
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [url]);
  if (!url) return <img src={profile.avatarUrl} alt={alt} className={className} />;
  return <video ref={ref} src={url} poster={profile.avatarUrl} aria-label={alt} autoPlay loop muted playsInline className={className} />;
}
