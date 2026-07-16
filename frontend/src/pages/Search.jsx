import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search as SearchIcon, UserPlus, UserMinus } from "lucide-react";

import {
  useSearchUsers,
  useFollowUser,
  useCurrentUser,
} from "../hooks/useUserProfile";
import { Layout } from "../components/Layout";
import { Avatar } from "../components/Avatar";

export default function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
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
      const followingId =
        typeof followingUser === "object" ? followingUser._id : followingUser;
      return followingId === userId;
    });
  };

  return (
    <Layout>
      {/* Sticky Header with Search Input */}
      <header className="sticky top-0 z-10 p-4 border-b bg-base-100/80 border-base-300 backdrop-blur-md">
        <div className="relative">
          <input
            type="text"
            placeholder="사용자 아이디, 이름, 이메일 검색..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full py-3 pr-4 text-sm transition border rounded-full bg-base-200 border-base-300 focus:border-primary text-base-content pl-11 focus:outline-none placeholder:text-base-content/60"
          />
          <SearchIcon className="absolute left-4 top-3.5 h-4.5 w-4.5 text-base-content/60" />
        </div>
      </header>

      {/* Search Results */}
      <div className="p-4 pb-12">
        {query.trim() === "" ? (
          <div className="py-32 text-center">
            <p className="text-sm text-base-content/60">
              관심 있는 사용자를 검색해 보세요.
            </p>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-md text-primary"></span>
          </div>
        ) : users.length === 0 ? (
          <div className="py-32 text-center">
            <p className="text-sm text-base-content/60">
              "{query}"에 대한 검색 결과가 없습니다.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {users.map((user) => {
              const isMe = currentUser?._id === user._id;
              const following = isFollowing(user._id);

              return (
                <li
                  key={user._id}
                  onClick={() => navigate(`/user/${user.username}`)}
                  className="flex items-center justify-between p-4 transition duration-200 border cursor-pointer rounded-2xl bg-base-200/40 border-base-300 hover:bg-base-200 group"
                >
                  <div className="flex items-center min-w-0 gap-3">
                    <Avatar user={user} size="h-11 w-11" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-base-content truncate hover:underline">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="text-xs truncate text-base-content/60">
                        @{user.username}
                      </span>
                    </div>
                  </div>

                  {!isMe && (
                    <button
                      onClick={(e) => handleFollowToggle(e, user._id)}
                      className={`btn btn-sm rounded-full font-bold px-4 transition ${
                        following
                          ? "btn-outline hover:btn-error border-base-content/30 text-base-content"
                          : "btn-primary border-none text-primary-content"
                      }`}
                    >
                      {following ? (
                        <>
                          <UserMinus className="h-3.5 w-3.5 mr-1" />
                          <span className="group-hover:hidden">팔로잉</span>
                          <span className="hidden group-hover:inline">
                            언팔로우
                          </span>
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
