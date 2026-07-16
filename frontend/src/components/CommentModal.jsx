import { useState } from "react";
import { X, Trash2, Send } from "lucide-react";

import { useCurrentUser } from "../hooks/useUserProfile";
import {
  useComments,
  useCreateComment,
  useDeleteComment,
} from "../hooks/useComments";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import { Avatar } from "./Avatar";

export const CommentModal = ({ isOpen, onClose, post }) => {
  const { data: currentUser } = useCurrentUser();
  const { data: comments = [], isLoading } = useComments(post?._id);
  const createCommentMutation = useCreateComment();
  const deleteCommentMutation = useDeleteComment();
  const [commentText, setCommentText] = useState("");

  if (!isOpen || !post) return null;

  const handleSend = () => {
    if (!commentText.trim()) return;
    createCommentMutation.mutate(
      { postId: post._id, content: commentText.trim() },
      {
        onSuccess: () => {
          setCommentText("");
        },
      },
    );
  };

  const handleDelete = (commentId) => {
    if (window.confirm("정말 이 답글을 삭제하시겠습니까?")) {
      deleteCommentMutation.mutate({ commentId, postId: post._id });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-base-300/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-base-100 border border-base-300 rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-base-300">
          <h3 className="text-lg font-bold text-base-content">답글</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-base-200 text-base-content/50 hover:text-base-content transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Post Summary */}
        <div className="flex gap-3 p-4 mx-4 my-3 border bg-base-200/60 border-base-300 rounded-2xl">
          <Avatar user={post.user} size="h-10 w-10" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-sm font-bold text-base-content">
                {post.user?.firstName} {post.user?.lastName}
              </span>
              <span className="text-xs text-base-content/50">
                @{post.user?.username}
              </span>
            </div>
            <p className="text-sm whitespace-pre-wrap text-base-content/80">
              {post.content}
            </p>
          </div>
        </div>

        {/* Comments List */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-md text-primary"></span>
            </div>
          ) : comments.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-base-content/40">
                첫 번째 답글을 남겨보세요!
              </p>
            </div>
          ) : (
            comments.map((comment) => {
              const isOwnComment = currentUser?._id === comment.user?._id;

              return (
                <div key={comment._id} className="flex items-start gap-3 group">
                  <Avatar user={comment.user} size="h-8 w-8" />
                  <div className="flex-1 min-w-0 p-3 border bg-base-200/60 rounded-2xl border-base-300">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-base-content truncate">
                          {comment.user?.firstName} {comment.user?.lastName}
                        </span>
                        <span className="text-[10px] text-base-content/50 truncate">
                          @{comment.user?.username}
                        </span>
                        <span className="text-[10px] text-base-content/30 shrink-0">
                          • {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      {isOwnComment && (
                        <button
                          onClick={() => handleDelete(comment._id)}
                          className="p-1 text-error transition rounded opacity-0 hover:text-error hover:bg-error/10 group-hover:opacity-100"
                          title="삭제"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-base-content/80 wrap-break-word">
                      {comment.content}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Comment Input */}
        <div className="flex items-center gap-3 p-4 border-t border-base-300 bg-base-200/30">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="답글을 남겨주세요..."
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            className="flex-1 bg-base-200 border border-base-300 focus:border-primary text-sm text-base-content px-4 py-2.5 rounded-full focus:outline-none placeholder:text-base-content/40"
          />
          <button
            onClick={handleSend}
            disabled={!commentText.trim() || createCommentMutation.isPending}
            className={`p-2.5 rounded-full transition active:scale-95 ${
              commentText.trim()
                ? "bg-primary hover:opacity-90 text-primary-content"
                : "bg-base-300 text-base-content/30 cursor-not-allowed"
            }`}
          >
            {createCommentMutation.isPending ? (
              <span className="loading loading-spinner loading-xs"></span>
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
