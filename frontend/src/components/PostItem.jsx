import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Repeat2, Share, Trash2 } from "lucide-react";

import { useCurrentUser } from "../hooks/useUserProfile";
import { useLikePost, useDeletePost } from "../hooks/usePosts";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import { CommentModal } from "./CommentModal";
import { Avatar } from "./Avatar";

export const PostItem = ({ post }) => {
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const likeMutation = useLikePost();
  const deleteMutation = useDeletePost();

  const [commentModalOpen, setCommentModalOpen] = useState(false);

  const isLiked = currentUser ? post.likes.includes(currentUser._id) : false;
  const isOwnPost = currentUser ? post.user?._id === currentUser._id : false;

  const handleLike = (e) => {
    e.stopPropagation();
    likeMutation.mutate(post._id);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm("정말 이 게시글을 삭제하시겠습니까?")) {
      deleteMutation.mutate(post._id);
    }
  };

  const handleGoToProfile = (e) => {
    e.stopPropagation();
    if (post.user?.username) {
      navigate(`/user/${post.user.username}`);
    }
  };

  const handleShare = (e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/user/${post.user?.username}`;
    navigator.clipboard.writeText(url).then(
      () => alert("프로필 링크가 클립보드에 복사되었습니다!"),
      (err) => console.error("Could not copy text: ", err),
    );
  };

  const fullName = `${post.user?.firstName || ""} ${post.user?.lastName || ""}`;
  const timeAgo = formatTimeAgo(post.createdAt);

  return (
    <>
      <article className="p-4 transition duration-200 border-b cursor-pointer bg-base-100 border-base-300 hover:bg-base-200/50">
        <div className="flex gap-3">
          {/* User Avatar */}
          <div
            onClick={handleGoToProfile}
            className="transition shrink-0 active:scale-95"
          >
            <Avatar user={post.user} size="h-10 w-10" />
          </div>

          {/* Post Details */}
          <div className="flex-1 min-w-0">
            {/* Header Info */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div
                onClick={handleGoToProfile}
                className="flex items-center gap-1.5 min-w-0 hover:underline cursor-pointer"
              >
                <span className="text-sm font-bold text-base-content truncate max-w-35 md:max-w-none">
                  {fullName}
                </span>
                <span className="text-xs truncate text-base-content/60 max-w-25 md:max-w-none">
                  @{post.user?.username}
                </span>
                <span className="text-xs text-base-content/55 shrink-0">
                  • {timeAgo}
                </span>
              </div>

              {isOwnPost && (
                <button
                  onClick={handleDelete}
                  className="text-error/80 hover:text-error p-1.5 rounded-full hover:bg-error/10 active:scale-95 transition"
                  title="삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Post Content */}
            {post.content && (
              <p className="mb-3 text-sm leading-relaxed whitespace-pre-wrap text-base-content">
                {post.content}
              </p>
            )}

            {/* Post Image */}
            {post.image && (
              <div className="mb-3 overflow-hidden border rounded-2xl border-base-300 max-h-96">
                <img
                  src={post.image}
                  alt="Post attachment"
                  className="w-full h-full object-cover hover:scale-[1.02] transition duration-300"
                />
              </div>
            )}

            {/* Action Row */}
            <div className="flex items-center justify-between max-w-md mt-2 text-base-content/65">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCommentModalOpen(true);
                }}
                className="flex items-center gap-2 transition hover:text-primary group"
              >
                <span className="p-2 rounded-full group-hover:bg-primary/10">
                  <MessageCircle className="w-4 h-4" />
                </span>
                <span className="text-xs">
                  {post.comments ? post.comments.length : 0}
                </span>
              </button>

              <button className="flex items-center gap-2 transition hover:text-success group">
                <span className="p-2 rounded-full group-hover:bg-success/10">
                  <Repeat2 className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs">0</span>
              </button>

              <button
                onClick={handleLike}
                className={`flex items-center gap-2 transition group ${
                  isLiked ? "text-error" : "hover:text-error"
                }`}
              >
                <span className={`p-2 rounded-full group-hover:bg-error/10`}>
                  <Heart
                    className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                  />
                </span>
                <span className="text-xs">
                  {post.likes ? post.likes.length : 0}
                </span>
              </button>

              <button
                onClick={handleShare}
                className="flex items-center gap-2 transition hover:text-primary group"
                title="공유하기"
              >
                <span className="p-2 rounded-full group-hover:bg-primary/10">
                  <Share className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </article>

      <CommentModal
        isOpen={commentModalOpen}
        onClose={() => setCommentModalOpen(false)}
        post={post}
      />
    </>
  );
};
