import { useState } from 'react';
import { X, Trash2, Send } from 'lucide-react';
import { useCurrentUser } from '../hooks/useUserProfile';
import { useComments, useCreateComment, useDeleteComment } from '../hooks/useComments';
import { formatTimeAgo } from '../utils/formatTimeAgo';

export const CommentModal = ({ isOpen, onClose, post }) => {
  const { data: currentUser } = useCurrentUser();
  const { data: comments = [], isLoading } = useComments(post?._id);
  const createCommentMutation = useCreateComment();
  const deleteCommentMutation = useDeleteComment();
  const [commentText, setCommentText] = useState('');

  if (!isOpen || !post) return null;

  const handleSend = () => {
    if (!commentText.trim()) return;
    createCommentMutation.mutate(
      { postId: post._id, content: commentText.trim() },
      {
        onSuccess: () => {
          setCommentText('');
        },
      }
    );
  };

  const handleDelete = (commentId) => {
    if (window.confirm('정말 이 답글을 삭제하시겠습니까?')) {
      deleteCommentMutation.mutate({ commentId, postId: post._id });
    }
  };

  const postAvatar =
    post.user?.profilePicture ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h3 className="text-lg font-bold text-white">답글</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Post Summary */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/20 flex gap-3">
          <img
            src={postAvatar}
            alt="avatar"
            className="h-10 w-10 rounded-full object-cover shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="font-bold text-sm text-white">
                {post.user?.firstName} {post.user?.lastName}
              </span>
              <span className="text-xs text-slate-500">@{post.user?.username}</span>
            </div>
            <p className="text-sm text-slate-300 whitespace-pre-wrap">{post.content}</p>
          </div>
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-md text-sky-500"></span>
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-slate-500">첫 번째 답글을 남겨보세요!</p>
            </div>
          ) : (
            comments.map((comment) => {
              const commentAvatar =
                comment.user?.profilePicture ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';
              const isOwnComment = currentUser?._id === comment.user?._id;

              return (
                <div key={comment._id} className="flex gap-3 items-start group">
                  <img
                    src={commentAvatar}
                    alt="avatar"
                    className="h-8 w-8 rounded-full object-cover shrink-0 border border-slate-800"
                  />
                  <div className="flex-1 min-w-0 bg-slate-850 p-3 rounded-2xl border border-slate-800/40">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-bold text-xs text-white truncate">
                          {comment.user?.firstName} {comment.user?.lastName}
                        </span>
                        <span className="text-[10px] text-slate-500 truncate">
                          @{comment.user?.username}
                        </span>
                        <span className="text-[10px] text-slate-600 shrink-0">
                          • {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      {isOwnComment && (
                        <button
                          onClick={() => handleDelete(comment._id)}
                          className="text-red-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
                          title="삭제"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300 break-words">
                      {comment.content}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Comment Input */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex gap-3 items-center">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="답글을 남겨주세요..."
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 bg-slate-900 border border-slate-850 focus:border-sky-500 text-sm text-slate-100 px-4 py-2.5 rounded-full focus:outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!commentText.trim() || createCommentMutation.isPending}
            className={`p-2.5 rounded-full transition active:scale-95 ${
              commentText.trim()
                ? 'bg-sky-500 hover:bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-550 cursor-not-allowed'
            }`}
          >
            {createCommentMutation.isPending ? (
              <span className="loading loading-spinner loading-xs"></span>
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
