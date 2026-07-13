import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Repeat2, Share, Trash2 } from 'lucide-react';
import { useCurrentUser } from '../hooks/useUserProfile';
import { useLikePost, useDeletePost } from '../hooks/usePosts';
import { formatTimeAgo } from '../utils/formatTimeAgo';
import { CommentModal } from './CommentModal';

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
    if (window.confirm('정말 이 게시글을 삭제하시겠습니까?')) {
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
      () => alert('프로필 링크가 클립보드에 복사되었습니다!'),
      (err) => console.error('Could not copy text: ', err)
    );
  };

  const userAvatar =
    post.user?.profilePicture ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';
  const fullName = `${post.user?.firstName || ''} ${post.user?.lastName || ''}`;
  const timeAgo = formatTimeAgo(post.createdAt);

  return (
    <>
      <article className="p-4 bg-slate-900/10 border-b border-slate-800 hover:bg-slate-900/30 transition duration-200 cursor-pointer">
        <div className="flex gap-3">
          {/* User Avatar */}
          <div onClick={handleGoToProfile} className="shrink-0 active:scale-95 transition">
            <img
              src={userAvatar}
              alt="avatar"
              className="h-10 w-10 rounded-full object-cover border border-slate-800"
            />
          </div>

          {/* Post Details */}
          <div className="flex-1 min-w-0">
            {/* Header Info */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div
                onClick={handleGoToProfile}
                className="flex items-center gap-1.5 min-w-0 hover:underline cursor-pointer"
              >
                <span className="font-bold text-sm text-white truncate max-w-[140px] md:max-w-none">
                  {fullName}
                </span>
                <span className="text-xs text-slate-500 truncate max-w-[100px] md:max-w-none">
                  @{post.user?.username}
                </span>
                <span className="text-xs text-slate-650 shrink-0">• {timeAgo}</span>
              </div>

              {isOwnPost && (
                <button
                  onClick={handleDelete}
                  className="text-red-500/80 hover:text-red-400 p-1.5 rounded-full hover:bg-red-500/10 active:scale-95 transition"
                  title="삭제"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Post Content */}
            {post.content && (
              <p className="text-sm leading-relaxed text-slate-200 mb-3 whitespace-pre-wrap">
                {post.content}
              </p>
            )}

            {/* Post Image */}
            {post.image && (
              <div className="mb-3 rounded-2xl overflow-hidden border border-slate-800 max-h-96">
                <img
                  src={post.image}
                  alt="Post attachment"
                  className="w-full h-full object-cover hover:scale-[1.02] transition duration-300"
                />
              </div>
            )}

            {/* Action Row */}
            <div className="flex justify-between items-center max-w-md mt-2 text-slate-500">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCommentModalOpen(true);
                }}
                className="flex items-center gap-2 hover:text-sky-500 transition group"
              >
                <span className="p-2 rounded-full group-hover:bg-sky-500/10">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <span className="text-xs">{post.comments ? post.comments.length : 0}</span>
              </button>

              <button className="flex items-center gap-2 hover:text-green-500 transition group">
                <span className="p-2 rounded-full group-hover:bg-green-500/10">
                  <Repeat2 className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs">0</span>
              </button>

              <button
                onClick={handleLike}
                className={`flex items-center gap-2 transition group ${
                  isLiked ? 'text-pink-500' : 'hover:text-pink-500'
                }`}
              >
                <span className={`p-2 rounded-full group-hover:bg-pink-500/10`}>
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                </span>
                <span className="text-xs">{post.likes ? post.likes.length : 0}</span>
              </button>

              <button
                onClick={handleShare}
                className="flex items-center gap-2 hover:text-sky-500 transition group"
                title="공유하기"
              >
                <span className="p-2 rounded-full group-hover:bg-sky-500/10">
                  <Share className="h-4 w-4" />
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
