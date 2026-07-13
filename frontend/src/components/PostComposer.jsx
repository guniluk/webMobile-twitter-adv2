import { useState, useRef } from 'react';
import { useUser } from '@clerk/clerk-react';
import { X, FileImage } from 'lucide-react';
import { useCreatePost } from '../hooks/usePosts';

export const PostComposer = () => {
  const { user } = useUser();
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const fileInputRef = useRef(null);

  const createPostMutation = useCreatePost();

  const userAvatar =
    user?.imageUrl ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePost = async () => {
    if (!content.trim() && !imageFile) return;

    createPostMutation.mutate(
      { content, imageFile },
      {
        onSuccess: () => {
          setContent('');
          handleRemoveImage();
        },
      }
    );
  };

  const isPostEmpty = !content.trim() && !imageFile;
  const isLoading = createPostMutation.isPending;

  return (
    <div className="m-4 p-4 rounded-2xl border border-sky-950/40 dark:border-sky-800 bg-slate-900/40 backdrop-blur-md">
      <div className="flex gap-4">
        {/* Avatar */}
        <img
          src={userAvatar}
          alt="avatar"
          className="w-10 h-10 rounded-full object-cover shrink-0"
        />

        {/* Input & Actions */}
        <div className="flex-1 min-w-0">
          <textarea
            placeholder="무슨 일이 일어나고 있나요?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={isLoading}
            rows={3}
            className="w-full bg-transparent text-slate-100 text-base leading-relaxed py-1 focus:outline-none resize-none placeholder-slate-500"
          />

          {/* Selected Image Preview */}
          {imagePreview && (
            <div className="relative mt-3 rounded-2xl overflow-hidden border border-slate-800">
              <img
                src={imagePreview}
                alt="Upload Preview"
                className="w-full max-h-80 object-cover"
              />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute top-2 right-2 bg-slate-900/80 hover:bg-slate-950 p-2 rounded-full text-white transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Action Row */}
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-800/80">
            {/* Image Pick Button */}
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="p-2 rounded-full text-sky-500 hover:bg-sky-500/10 active:scale-95 transition"
                title="이미지 추가"
              >
                <FileImage className="h-5 w-5" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                accept="image/*"
                className="hidden"
              />
            </div>

            {/* Post Submit Button */}
            <button
              onClick={handlePost}
              disabled={isPostEmpty || isLoading}
              className={`btn btn-sm h-9 px-6 rounded-full border-none font-bold text-sm ${
                isPostEmpty || isLoading
                  ? 'bg-sky-500/50 text-slate-200 cursor-not-allowed'
                  : 'bg-sky-500 hover:bg-sky-600 text-white active:scale-95'
              }`}
            >
              {isLoading ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                '게시하기'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
