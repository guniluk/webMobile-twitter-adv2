import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, UserPlus, UserMinus } from 'lucide-react';
import { useSearchUsers, useFollowUser, useCurrentUser } from '../hooks/useUserProfile';
import { Layout } from '../components/Layout';

export default function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data: currentUser } = useCurrentUser();
  const { data: users = [], isLoading } = useSearchUsers(query);
  const followMutation = useFollowUser();

  const handleFollowToggle = (e, userId) => {
    e.stopPropagation();
    followMutation.mutate(userId);
  };

  const isFollowing = (userId) => {
    if (!currentUser || !currentUser.following) return false;
    return currentUser.following.some((followingUser) => {
      // populate된 상태이므로 followingUser._id 혹은 followingUser string일 수 있음
      const followingId = typeof followingUser === 'object' ? followingUser._id : followingUser;
      return followingId === userId;
    });
  };

  return (
    <Layout>
      {/* Sticky Header with Search Input */}
      <header className="sticky top-0 z-10 p-4 bg-slate-950/70 border-b border-slate-800 backdrop-blur-md">
        <div className="relative">
          <input
            type="text"
            placeholder="사용자 아이디, 이름, 이메일 검색..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 focus:border-sky-500 text-sm text-slate-100 pl-11 pr-4 py-3 rounded-full focus:outline-none transition placeholder-slate-500"
          />
          <SearchIcon className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-500" />
        </div>
      </header>

      {/* Search Results */}
      <div className="p-4 pb-12">
        {query.trim() === '' ? (
          <div className="text-center py-32">
            <p className="text-sm text-slate-500">관심 있는 사용자를 검색해 보세요.</p>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-md text-sky-500"></span>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-32">
            <p className="text-sm text-slate-500">"{query}"에 대한 검색 결과가 없습니다.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {users.map((user) => {
              // 자신은 검색 결과에서 제외하거나 팔로우 버튼 비활성화
              const isMe = currentUser?._id === user._id;
              const following = isFollowing(user._id);

              return (
                <li
                  key={user._id}
                  onClick={() => navigate(`/user/${user.username}`)}
                  className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/30 border border-slate-800/60 hover:bg-slate-900/80 transition duration-200 cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={user.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt="avatar"
                      className="h-11 w-11 rounded-full object-cover border border-slate-700 shrink-0"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-sm text-white truncate hover:underline">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="text-xs text-slate-500 truncate">
                        @{user.username}
                      </span>
                    </div>
                  </div>

                  {!isMe && (
                    <button
                      onClick={(e) => handleFollowToggle(e, user._id)}
                      className={`btn btn-sm rounded-full font-bold px-4 transition ${
                        following
                          ? 'bg-slate-800 hover:bg-red-500/10 hover:text-red-500 border border-slate-700 text-white hover:border-red-500/30'
                          : 'bg-sky-500 hover:bg-sky-600 border-none text-white'
                      }`}
                    >
                      {following ? (
                        <>
                          <UserMinus className="h-3.5 w-3.5 mr-1" />
                          <span className="group-hover:hidden">팔로잉</span>
                          <span className="hidden group-hover:inline">언팔로우</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5 mr-1" />
                          <span>팔로우</span>
                        </>
                      )}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Layout>
  );
}
