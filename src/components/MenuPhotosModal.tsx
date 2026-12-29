import {useState} from 'react';
import {X} from 'lucide-react';
import {ORIGINAL_MENU_PHOTOS} from '../data/phuzionData';

interface MenuPhotosModalProps {
  open: boolean;
  onClose: () => void;
}

export function MenuPhotosModal({open, onClose}: MenuPhotosModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!open) return null;

  const activePhoto = ORIGINAL_MENU_PHOTOS[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Original printed menu photos"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-xl border border-[#E4DDD5] overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E4DDD5]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#261E24] leading-tight">
              Printed Menu Photos
            </h2>
            <p className="text-xs text-[#655B57] mt-0.5">
              Original uploaded menu cards for Phuzion The Cafe Bakery
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu photos"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E4DDD5] text-[#261E24] hover:bg-[#FAF8F6] transition-colors focus-visible:outline-2 focus-visible:outline-[#261E24]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-5 py-3 border-b border-[#E4DDD5] bg-[#FAF8F6]">
          {ORIGINAL_MENU_PHOTOS.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeIndex === index
                  ? 'bg-[#261E24] text-white'
                  : 'text-[#655B57] hover:text-[#261E24] hover:bg-white'
              }`}
            >
              {photo.title}
            </button>
          ))}
        </div>

        <div className="overflow-auto p-5 bg-[#FAF8F6] flex-1 flex flex-col items-center">
          <div className="w-full max-w-xl bg-white border border-[#E4DDD5] rounded-lg overflow-hidden">
            <img
              src={activePhoto.src}
              alt={`Phuzion ${activePhoto.title}`}
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain max-h-[65vh]"
            />
          </div>
          <p className="text-xs text-[#655B57] mt-3 text-center">
            {activePhoto.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
