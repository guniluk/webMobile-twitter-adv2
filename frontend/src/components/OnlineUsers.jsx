/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { subscribeOnlineUsers } from '../utils/socket';
import { MessageSquare, Users, Send } from 'lucide-react';
import { useCurrentUser } from '../hooks/useUserProfile';
import { useApiClient, userApi } from '../utils/api';
import { useNotificationStore } from '../store/notificationStore';

export const OnlineUsers = ({ width }) => {
  const navigate = useNavigate();
  const api = useApiClient();
  const { data: currentUser } = useCurrentUser();
  const [onlineIds, setOnlineIds] = useState([]);
  const [onlineUsersData, setOnlineUsersData] = useState([]);
  const [loading, setLoading] = useState(false);
  const unreadSenders = useNotificationStore((state) => state.unreadSenders);
  const prevIdsRef = useRef([]);

  // socket에서 실시간으로 온라인 유저 id 목록 구독
  useEffect(() => {
    const unsubscribe = subscribeOnlineUsers((users) => {
      setOnlineIds(users);
    });
    return () => unsubscribe();
  }, []);

  // 온라인 유저 id 목록이 바뀔 때마다 상세 프로필을 조회 (자신 제외)
  useEffect(() => {
    const filteredIds = onlineIds.filter((id) => id !== currentUser?._id).sort();
    
    // 이전 온라인 아이디들과 배열 원소가 완전히 일치하는지 비교
    const isSame =
      prevIdsRef.current.length === filteredIds.length &&
      prevIdsRef.current.every((val, index) => val === filteredIds[index]);

    if (isSame) return; // 동일하다면 API 호출 스킵
    prevIdsRef.current = filteredIds;

    const fetchUsers = async () => {
      if (filteredIds.length === 0) {
        setOnlineUsersData([]);
        return;
      }

      setLoading(true);
      try {
        const response = await userApi.getUsersByIds(api, filteredIds);
        setOnlineUsersData(response.data.users || []);
      } catch (err) {
        console.error('Error fetching online user details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser && onlineIds.length > 0) {
      fetchUsers();
    } else {
      setOnlineUsersData([]);
    }
  }, [onlineIds, currentUser, api]);

  const startChat = (user) => {
    navigate(`/messages?recipientId=${user._id}&username=${user.username}&firstName=${user.firstName}&lastName=${user.lastName}`);
  };

  return (
    <div
      style={{ width: `${width}px`, display: width > 0 ? undefined : 'none' }}
      className="hidden lg:block shrink-0 border-l border-slate-800 p-6 bg-slate-950/20 h-screen sticky top-0 overflow-y-auto"
    >
      <div className="flex items-center gap-2 mb-6">
        <Users className="h-5 w-5 text-sky-500" />
        <h2 className="text-lg font-bold text-white">온라인 사용자</h2>
      </div>

      {loading && onlineUsersData.length === 0 ? (
        <div className="flex justify-center py-8">
          <span className="loading loading-spinner loading-md text-sky-500"></span>
        </div>
      ) : onlineUsersData.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-8">
          현재 온라인 상태인 다른 사용자가 없습니다.
        </p>
      ) : (
        <ul className="space-y-4">
          {onlineUsersData.map((user) => {
            const hasUnread = unreadSenders.includes(user._id);
            return (
              <li
                key={user._id}
                className={`flex items-center justify-between p-3 rounded-xl transition duration-200 relative ${
                  hasUnread
                    ? 'bg-sky-500/10 border border-sky-500/30 shadow-[0_0_12px_rgba(14,165,233,0.1)]'
                    : 'bg-slate-900/40 border border-slate-800/50 hover:bg-slate-900'
                }`}
              >
                <div
                  onClick={() => navigate(`/user/${user.username}`)}
                  className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                >
                  <div className="relative shrink-0">
                    <img
                      src={user.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt="avatar"
                      className="h-10 w-10 rounded-full object-cover border border-slate-700"
                    />
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-slate-900"></span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">
                        {user.firstName} {user.lastName}
                      </span>
                      {hasUnread && (
                        <span className="inline-flex items-center justify-center text-sky-400 animate-bounce" title="새 메시지 도착">
                          <Send className="h-3 w-3 fill-sky-400/20 rotate-45" />
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-500 truncate">
                      @{user.username}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => startChat(user)}
                  className={`btn btn-circle btn-sm ${
                    hasUnread
                      ? 'bg-sky-500 text-white hover:bg-sky-600 border-none shadow-[0_0_8px_rgba(14,165,233,0.4)] animate-pulse'
                      : 'btn-ghost text-sky-500 hover:bg-sky-500/10'
                  } active:scale-95`}
                  title={hasUnread ? "새 메시지 확인하기" : "메시지 보내기"}
                >
                  {hasUnread ? (
                    <Send className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

