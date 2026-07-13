import { X } from 'lucide-react';

export const EditProfileModal = ({
  isOpen,
  onClose,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  bio,
  setBio,
  location,
  setLocation,
  onSave,
  isPending,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h3 className="text-lg font-bold text-white">프로필 수정</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* First Name Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              이름 (First Name)
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={isPending}
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 text-sm text-slate-100 px-4 py-2.5 rounded-xl focus:outline-none transition"
            />
          </div>

          {/* Last Name Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              성 (Last Name)
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={isPending}
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 text-sm text-slate-100 px-4 py-2.5 rounded-xl focus:outline-none transition"
            />
          </div>

          {/* Bio Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              자기소개 (Bio)
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              disabled={isPending}
              rows={3}
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 text-sm text-slate-100 px-4 py-2.5 rounded-xl focus:outline-none resize-none transition"
            />
          </div>

          {/* Location Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              위치 (Location)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={isPending}
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 text-sm text-slate-100 px-4 py-2.5 rounded-xl focus:outline-none transition"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isPending}
            className="btn btn-ghost btn-sm rounded-full text-slate-400 hover:text-white"
          >
            취소
          </button>
          <button
            onClick={onSave}
            disabled={isPending}
            className="btn btn-sky btn-sm bg-sky-500 hover:bg-sky-600 border-none rounded-full text-white font-bold px-6 active:scale-95"
          >
            {isPending ? (
              <span className="loading loading-spinner loading-xs"></span>
            ) : (
              '저장'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
