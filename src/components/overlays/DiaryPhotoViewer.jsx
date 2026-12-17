import { X } from 'lucide-react';

/** Visualizador em tela cheia da foto do diário. */
export default function DiaryPhotoViewer({ ctx }) {
  const {
    diaryPhotoViewerSrc,
    nightMode,
    setDiaryPhotoViewerSrc
  } = ctx;

  return (
    <>
      {diaryPhotoViewerSrc && (
        <div
          onClick={() => setDiaryPhotoViewerSrc('')}
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"relative max-w-md w-full " + (nightMode ? "bg-zinc-950" : "bg-fundo-cartao") + " border border-zinc-800 rounded-3xl p-3 space-y-2.5 shadow-2xl"}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-zinc-200">Fotografia do diário</span>
              <button
                type="button"
                onClick={() => setDiaryPhotoViewerSrc('')}
                className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={diaryPhotoViewerSrc}
              alt="Registro do diário"
              className="w-full max-h-[72vh] object-contain rounded-2xl bg-zinc-900"
            />
          </div>
        </div>
      )}
    </>
  );
}
