import { useState, useRef } from "react";
import { useUser } from "@clerk/clerk-react";
import { X, FileImage } from "lucide-react";
import { useCreatePost } from "../hooks/usePosts";

export const PostComposer = () => {
  const { user } = useUser();
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const fileInputRef = useRef(null);

  const createPostMutation = useCreatePost();

  const userAvatar =
    user?.imageUrl ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100";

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
    setImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handlePost = async () => {
    if (!content.trim() && !imageFile) return;

    createPostMutation.mutate(
      { content, imageFile },
      {
        onSuccess: () => {
          setContent("");
          handleRemoveImage();
        },
      },
    );
  };

  const isPostEmpty = !content.trim() && !imageFile;
  const isLoading = createPostMutation.isPending;

  return (
    <div className="mx-4 my-6 p-5 rounded-3xl border-4 border-primary/40 bg-base-200/70 backdrop-blur-md shadow-xl dark:shadow-2xl shadow-primary/10 dark:shadow-primary/20 hover:border-primary/60 hover:shadow-2xl hover:shadow-primary/25 transition-all duration-300 scale-[1.01] hover:scale-[1.02]">
      <div className="flex gap-4">
        {/* Avatar */}
        <img
          src={userAvatar}
          alt="avatar"
          className="object-cover w-10 h-10 rounded-full shrink-0"
        />

        {/* Input & Actions */}
        <div className="flex-1 min-w-0">
          <textarea
            placeholder="무슨 일이 일어나고 있나요?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={isLoading}
            rows={3}
            className="w-full py-1 text-base leading-relaxed bg-transparent resize-none text-base-content focus:outline-none placeholder:text-base-content/60"
          />

          {/* Selected Image Preview */}
          {imagePreview && (
            <div className="relative mt-3 overflow-hidden border rounded-2xl border-base-300">
              <img
                src={imagePreview}
                alt="Upload Preview"
                className="object-cover w-full max-h-80"
              />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute p-2 transition rounded-full top-2 right-2 bg-base-100/80 hover:bg-base-100 text-base-content"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center justify-between pt-3 mt-3 border-t border-base-300">
            {/* Image Pick Button */}
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="p-2 transition rounded-full text-primary hover:bg-primary/10 active:scale-95"
                title="이미지 추가"
              >
                <FileImage className="w-5 h-5" />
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
              className={`flex items-center justify-center h-9 px-6 rounded-full font-black text-sm tracking-wider transition-all duration-200 border-2 ${
                isPostEmpty || isLoading
                  ? "bg-yellow-50/70 border-blue-200 text-black/25 cursor-not-allowed"
                  : "bg-yellow-100 border-blue-500 text-black hover:bg-yellow-200/80 hover:shadow-md hover:shadow-blue-500/10 active:scale-95 cursor-pointer"
              }`}
            >
              {isLoading ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                "게시하기"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
