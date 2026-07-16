import { useNavigate } from "react-router-dom";
import { Bell, Heart, MessageCircle, UserPlus, Trash2 } from "lucide-react";
import {
  useNotifications,
  useDeleteNotification,
} from "../hooks/useNotifications";
import { Layout } from "../components/Layout";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import { Avatar } from "../components/Avatar";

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
      case "follow":
        return <UserPlus className="w-5 h-5 fill-current text-primary" />;
      case "like":
        return <Heart className="w-5 h-5 text-error fill-current" />;
      case "comment":
        return (
          <MessageCircle className="w-5 h-5 text-success fill-current" />
        );
      default:
        return <Bell className="w-5 h-5 text-base-content/40" />;
    }
  };

  const getNotificationText = (notif, fullName) => {
    if (notif.message) return notif.message;

    switch (notif.type) {
      case "follow":
        return `${fullName}님이 회원님을 팔로우하기 시작했습니다.`;
      case "like":
        return `${fullName}님이 회원님의 게시글을 좋아합니다.`;
      case "comment":
        return `${fullName}님이 회원님의 게시글에 답글을 남겼습니다.`;
      default:
        return "새로운 알림이 도착했습니다.";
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
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-4 border-b bg-base-100/80 border-base-300 backdrop-blur-md">
        <h1 className="text-xl font-black text-base-content">알림</h1>
      </header>

      {/* Notifications List */}
      <div className="pb-12">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-4 py-32 text-center">
            <Bell className="w-12 h-12 mx-auto mb-4 text-base-content/20" />
            <p className="mb-1 font-bold text-base-content/40">
              알림이 비어 있습니다.
            </p>
            <p className="text-xs text-base-content/30">
              활동이 시작되면 여기에 알림이 표시됩니다.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-base-300">
            {notifications.map((notification) => {
              const fromUser = notification.from || {};
              const fullName =
                `${fromUser.firstName || ""} ${fromUser.lastName || ""}`.trim() ||
                fromUser.username ||
                "사용자";

              return (
                <div
                  key={notification._id}
                  onClick={() => handleRowClick(notification)}
                  className="flex items-start gap-4 p-4 transition duration-200 cursor-pointer hover:bg-base-200/50 group"
                >
                  {/* Icon Column */}
                  <div className="pt-1 shrink-0">
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content Column */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Avatar user={fromUser} size="h-7 w-7" />
                      <span className="text-sm font-bold text-base-content truncate max-w-30 md:max-w-none">
                        {fullName}
                      </span>
                      <span className="text-[10px] text-base-content/60 shrink-0">
                        {formatTimeAgo(notification.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm font-medium leading-relaxed text-base-content/80">
                      {getNotificationText(notification, fullName)}
                    </p>

                    {/* 댓글 알림 처리: 원 post + 남긴 댓글 */}
                    {notification.type === "comment" && (
                      <div className="mt-3 space-y-2">
                        {notification.post && notification.post.content && (
                          <div className="p-3 text-xs bg-base-200 rounded-2xl border-l-4 border-base-300 text-base-content/85">
                            <span className="block font-bold text-base-content/60 mb-1 text-[10px] uppercase tracking-wider">
                              원본 게시글
                            </span>
                            <p className="line-clamp-2">
                              {notification.post.content}
                            </p>
                          </div>
                        )}
                        {notification.comment &&
                          notification.comment.content && (
                            <div className="p-3 text-sm border bg-primary/5 rounded-2xl border-primary/10 text-base-content">
                              <span className="block font-bold text-primary mb-1 text-[10px] uppercase tracking-wider">
                                남긴 답글
                              </span>
                              <p className="leading-relaxed whitespace-pre-wrap">
                                {notification.comment.content}
                              </p>
                            </div>
                          )}
                      </div>
                    )}

                    {/* 좋아요 알림 처리: 해당 post 내용 */}
                    {notification.type === "like" &&
                      notification.post &&
                      notification.post.content && (
                        <div className="p-3 mt-3 text-xs border bg-error/5 rounded-2xl border-error/10 text-base-content/60">
                          <span className="block font-bold text-error mb-1 text-[10px] uppercase tracking-wider">
                            좋아요한 게시글
                          </span>
                          <p className="line-clamp-3 text-[13px] text-base-content/85 leading-relaxed mt-1">
                            {notification.post.content}
                          </p>
                        </div>
                      )}
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={(e) => handleDelete(e, notification._id)}
                    className="text-base-content/50 hover:text-error p-1.5 rounded-full hover:bg-base-200 transition md:opacity-0 group-hover:opacity-100"
                    title="삭제"
                  >
                    <Trash2 className="w-4 h-4" />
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
