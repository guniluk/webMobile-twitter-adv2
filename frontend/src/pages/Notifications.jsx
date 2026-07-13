import { useNavigate } from 'react-router-dom';
import { Bell, Heart, MessageCircle, UserPlus, Trash2 } from 'lucide-react';
import { useNotifications, useDeleteNotification } from '../hooks/useNotifications';
import { Layout } from '../components/Layout';
import { formatTimeAgo } from '../utils/formatTimeAgo';

export default function Notifications() {
  const navigate = useNavigate();
  const { data: notifications = [], isLoading } = useNotifications();
  const deleteMutation = useDeleteNotification();

  const handleDelete = (e, id) => {
    e.stopPropagation();
    deleteMutation.mutate(id);
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'follow':
        return <UserPlus className="h-5 w-5 text-sky-500 fill-current" />;
      case 'like':
        return <Heart className="h-5 w-5 text-pink-500 fill-current" />;
      case 'comment':
        return <MessageCircle className="h-5 w-5 text-green-500 fill-current" />;
      default:
        return <Bell className="h-5 w-5 text-slate-500" />;
    }
  };

  const getNotificationText = (notif, fullName) => {
    if (notif.message) return notif.message;

    switch (notif.type) {
      case 'follow':
        return `${fullName}님이 회원님을 팔로우하기 시작했습니다.`;
      case 'like':
        return `${fullName}님이 회원님의 게시글을 좋아합니다.`;
      case 'comment':
        return `${fullName}님이 회원님의 게시글에 답글을 남겼습니다.`;
      default:
        return '새로운 알림이 도착했습니다.';
    }
  };

  const handleRowClick = (notification) => {
    if (notification.from?.username) {
      navigate(`/user/${notification.from.username}`);
    }
  };

  return (
    <Layout>
      {/* Sticky Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-4 bg-slate-950/70 border-b border-slate-800 backdrop-blur-md">
        <h1 className="text-xl font-black text-white">알림</h1>
      </header>

      {/* Notifications List */}
      <div className="pb-12">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-lg text-sky-500"></span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-32 px-4">
            <Bell className="h-12 w-12 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-500 font-bold mb-1">알림이 비어 있습니다.</p>
            <p className="text-xs text-slate-650">활동이 시작되면 여기에 알림이 표시됩니다.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {notifications.map((notification) => {
              const fromUser = notification.from || {};
              const fromAvatar =
                fromUser.profilePicture ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';
              const fullName = `${fromUser.firstName || ''} ${fromUser.lastName || ''}`.trim() || fromUser.username || '사용자';

              return (
                <div
                  key={notification._id}
                  onClick={() => handleRowClick(notification)}
                  className="flex items-start gap-4 p-4 hover:bg-slate-900/30 transition duration-200 cursor-pointer group"
                >
                  {/* Icon Column */}
                  <div className="shrink-0 pt-1">
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content Column */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <img
                        src={fromAvatar}
                        alt="avatar"
                        className="h-7 w-7 rounded-full object-cover border border-slate-850 shrink-0"
                      />
                      <span className="font-bold text-sm text-white truncate max-w-[120px] md:max-w-none">
                        {fullName}
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {formatTimeAgo(notification.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-slate-300 font-medium leading-relaxed">
                      {getNotificationText(notification, fullName)}
                    </p>

                    {/* 댓글 알림 처리: 원 post + 남긴 댓글 */}
                    {notification.type === 'comment' && (
                      <div className="mt-3 space-y-2">
                        {notification.post && notification.post.content && (
                          <div className="bg-slate-900/40 p-3 rounded-2xl border-l-3 border-slate-700 text-xs text-slate-400">
                            <span className="block font-bold text-slate-500 mb-1 text-[10px] uppercase tracking-wider">원본 게시글</span>
                            <p className="line-clamp-2">{notification.post.content}</p>
                          </div>
                        )}
                        {notification.comment && notification.comment.content && (
                          <div className="bg-sky-500/5 p-3 rounded-2xl border border-sky-500/10 text-sm text-slate-200">
                            <span className="block font-bold text-sky-400 mb-1 text-[10px] uppercase tracking-wider">남긴 답글</span>
                            <p className="whitespace-pre-wrap leading-relaxed">{notification.comment.content}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 좋아요 알림 처리: 해당 post 내용 */}
                    {notification.type === 'like' && notification.post && notification.post.content && (
                      <div className="mt-3 bg-pink-500/5 p-3 rounded-2xl border border-pink-500/10 text-xs text-slate-400">
                        <span className="block font-bold text-pink-400 mb-1 text-[10px] uppercase tracking-wider">좋아요한 게시글</span>
                        <p className="line-clamp-3 text-[13px] text-slate-300 leading-relaxed mt-1">{notification.post.content}</p>
                      </div>
                    )}
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={(e) => handleDelete(e, notification._id)}
                    className="text-slate-650 hover:text-red-500 p-1.5 rounded-full hover:bg-slate-800 transition md:opacity-0 group-hover:opacity-100"
                    title="삭제"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
