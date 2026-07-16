/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Calendar,
  MapPin,
  MessageSquare,
  ArrowLeft,
  Edit3,
} from "lucide-react";
import { Layout } from "../components/Layout";
import {
  useUserProfile,
  useCurrentUser,
  useFollowUser,
  useUpdateProfile,
} from "../hooks/useUserProfile";
import { useUserPosts, useUserLikedPosts } from "../hooks/usePosts";
import { useUserComments } from "../hooks/useComments";
import { PostItem } from "../components/PostItem";
import { EditProfileModal } from "../components/EditProfileModal";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import { Avatar } from "../components/Avatar";

export default function Profile() {
  const { username } = useParams();
  const navigate = useNavigate();

  // State & Data
  const { data: userProfile, isLoading: isProfileLoading } =
    useUserProfile(username);
  const { data: currentUser } = useCurrentUser();
  const followMutation = useFollowUser();
  const updateProfileMutation = useUpdateProfile();

  const [activeTab, setActiveTab] = useState("posts"); // 'posts', 'comments', or 'likes'
  const { data: userPosts = [], isLoading: isPostsLoading } =
    useUserPosts(username);
  const { data: userComments = [], isLoading: isCommentsLoading } =
    useUserComments(username);
  const { data: likedPosts = [], isLoading: isLikesLoading } =
    useUserLikedPosts(username);

  // Edit Profile States
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setFirstName(userProfile.firstName || "");
      setLastName(userProfile.lastName || "");
      setBio(userProfile.bio || "");
      setLocation(userProfile.location || "");
    }
  }, [userProfile]);

  if (isProfileLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-40">
          <span className="loading loading-spinner loading-lg text-primary"></span>
        </div>
      </Layout>
    );
  }

  if (!userProfile) {
    return (
      <Layout>
        <div className="py-40 text-center">
          <p className="mb-2 font-bold text-base-content/40">
            사용자를 찾을 수 없습니다.
          </p>
          <button
            onClick={() => navigate("/")}
            className="text-primary hover:underline"
          >
            홈으로 돌아가기
          </button>
        </div>
      </Layout>
    );
  }

  const isMe = currentUser?._id === userProfile._id;
  const following = currentUser?.following?.some((f) => {
    const followingId = typeof f === "object" ? f._id : f;
    return followingId === userProfile._id;
  });

  const handleFollowToggle = () => {
    followMutation.mutate(userProfile._id);
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate(
      { firstName, lastName, bio, location },
      {
        onSuccess: () => {
          setEditModalOpen(false);
        },
      },
    );
  };

  const startDirectMessage = () => {
    navigate(
      `/messages?recipientId=${userProfile._id}&username=${userProfile.username}&firstName=${userProfile.firstName}&lastName=${userProfile.lastName}`,
    );
  };

  const formattedJoinedDate = () => {
    if (!userProfile.createdAt) return "";
    const date = new Date(userProfile.createdAt);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
  };

  return (
    <Layout>
      {/* Header with Back button */}
      <header className="sticky top-0 z-10 flex items-center gap-6 px-4 py-3 border-b bg-base-100/80 border-base-300 backdrop-blur-md">
        <button
          onClick={() => navigate(-1)}
          className="p-2 transition rounded-full hover:bg-base-200 text-primary active:scale-95"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-black leading-tight text-base-content">
            {userProfile.firstName} {userProfile.lastName}
          </h1>
          <span className="text-xs text-base-content/70">
            {activeTab === "posts"
              ? `${userPosts.length} 트윗`
              : activeTab === "comments"
                ? `${userComments.length} 답글`
                : `${likedPosts.length} 마음에 들어요`}
          </span>
        </div>
      </header>

      {/* Profile Info Card */}
      <div className="relative">
        {/* Banner */}
        <div className="relative border-b h-44 bg-gradient-to-r from-primary to-secondary border-base-300">
          {userProfile.bannerImage ? (
            <img
              src={userProfile.bannerImage}
              alt="banner"
              className="object-cover w-full h-full"
            />
          ) : (
            <img
              src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600"
              alt="banner"
              className="object-cover w-full h-full"
            />
          )}
        </div>

        {/* Avatar and Action buttons row */}
        <div className="px-4 flex justify-between items-end relative -mt-12.5 mb-4">
          <Avatar
            user={userProfile}
            size="w-24 h-24"
            className="border-4 rounded-full border-base-100 bg-base-200"
          />

          <div className="flex gap-2.5 pb-2">
            {isMe ? (
              <button
                onClick={() => setEditModalOpen(true)}
                className="px-5 font-bold border rounded-full btn btn-sm btn-outline border-base-300 text-base-content hover:bg-base-200"
              >
                <Edit3 className="h-3.5 w-3.5 mr-1" />
                프로필 수정
              </button>
            ) : (
              <>
                {/* DM Button */}
                <button
                  onClick={startDirectMessage}
                  className="border btn btn-circle btn-sm btn-outline border-base-300 text-primary hover:bg-base-200"
                  title="메시지 보내기"
                >
                  <MessageSquare className="h-4.5 w-4.5" />
                </button>

                {/* Follow Button */}
                <button
                  onClick={handleFollowToggle}
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseLeave={() => setIsHovered(false)}
                  disabled={followMutation.isPending}
                  className={`btn btn-sm rounded-full font-bold px-6 transition duration-200 ${
                    following
                      ? "btn-outline border-base-300 text-base-content hover:btn-error"
                      : "btn-primary border-none text-primary-content"
                  } active:scale-95`}
                >
                  {followMutation.isPending ? (
                    <span className="loading loading-spinner loading-xs"></span>
                  ) : following ? (
                    isHovered ? (
                      "언팔로우"
                    ) : (
                      "팔로잉"
                    )
                  ) : (
                    "팔로우"
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* User Info Texts */}
        <div className="px-4 mb-6 space-y-3">
          <div>
            <h2 className="text-xl font-black leading-tight text-base-content">
              {userProfile.firstName} {userProfile.lastName}
            </h2>
            <span className="text-sm text-base-content/65">
              @{userProfile.username}
            </span>
          </div>

          {userProfile.bio && (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-base-content/80">
              {userProfile.bio}
            </p>
          )}

          <div className="flex flex-wrap gap-4 text-xs text-base-content/70">
            {userProfile.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 shrink-0 text-base-content/55" />
                <span>{userProfile.location}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 shrink-0 text-base-content/55" />
              <span>{formattedJoinedDate()} 가입</span>
            </div>
          </div>

          <div className="flex gap-4 text-xs">
            <span className="text-base-content/70">
              <strong className="mr-1 font-bold text-base-content">
                {userProfile.following ? userProfile.following.length : 0}
              </strong>
              팔로잉
            </span>
            <span className="text-base-content/70">
              <strong className="mr-1 font-bold text-base-content">
                {userProfile.followers ? userProfile.followers.length : 0}
              </strong>
              팔로워
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-base-300">
        <button
          onClick={() => setActiveTab("posts")}
          className={`flex-1 text-center py-3.5 font-bold text-sm transition ${
            activeTab === "posts"
              ? "text-primary border-b-2 border-primary"
              : "text-base-content/70 hover:text-base-content"
          }`}
        >
          게시글
        </button>
        <button
          onClick={() => setActiveTab("comments")}
          className={`flex-1 text-center py-3.5 font-bold text-sm transition ${
            activeTab === "comments"
              ? "text-primary border-b-2 border-primary"
              : "text-base-content/70 hover:text-base-content"
          }`}
        >
          댓글
        </button>
        <button
          onClick={() => setActiveTab("likes")}
          className={`flex-1 text-center py-3.5 font-bold text-sm transition ${
            activeTab === "likes"
              ? "text-primary border-b-2 border-primary"
              : "text-base-content/70 hover:text-base-content"
          }`}
        >
          마음에 들어요
        </button>
      </div>

      {/* Feed list depending on selected tab */}
      <div className="pb-12">
        {activeTab === "posts" ? (
          isPostsLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-md text-primary"></span>
            </div>
          ) : userPosts.length === 0 ? (
            <div className="py-20 text-center text-base-content/40">
              <p className="text-sm font-semibold">작성한 게시글이 없습니다.</p>
            </div>
          ) : (
            <div className="divide-y divide-base-300">
              {userPosts.map((post) => (
                <PostItem key={post._id} post={post} />
              ))}
            </div>
          )
        ) : activeTab === "comments" ? (
          isCommentsLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-md text-primary"></span>
            </div>
          ) : userComments.length === 0 ? (
            <div className="py-20 text-center text-base-content/40">
              <p className="text-sm font-semibold">작성한 댓글이 없습니다.</p>
            </div>
          ) : (
            <div className="border-t divide-y divide-base-300 border-base-300">
              {userComments.map((comment) => (
                <div
                  key={comment._id}
                  className="p-4 transition duration-200 hover:bg-base-200/50"
                >
                  {/* Parent Post Preview (흐리게 뒤로 보냄) */}
                  {comment.post ? (
                    <div className="relative flex gap-3 pl-3 mb-3 border-l-2 border-base-300">
                      <Avatar
                        user={comment.post.user}
                        size="h-7 w-7"
                        className="opacity-60"
                      />
                      <div className="flex-1 min-w-0 opacity-60">
                        <div className="flex items-center gap-1.5 mb-0.5 text-[11px] text-base-content/60">
                          <span className="font-bold text-base-content/75">
                            {comment.post.user?.firstName}{" "}
                            {comment.post.user?.lastName}
                          </span>
                          <span>@{comment.post.user?.username}</span>
                        </div>
                        <p className="text-xs truncate text-base-content/70">
                          {comment.post.content}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-2 text-xs italic text-base-content/30">
                      삭제된 게시글에 작성된 댓글입니다.
                    </div>
                  )}

                  {/* My Comment (박스로 감싸며 강력하게 강조) */}
                  <div className="flex items-start gap-3 p-4 mt-1 border shadow-sm bg-base-200/60 border-base-300 rounded-2xl">
                    <Avatar user={comment.user} size="h-10 w-10" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1.5 text-xs text-base-content/70">
                        <span className="text-sm font-bold text-base-content">
                          {comment.user?.firstName} {comment.user?.lastName}
                        </span>
                        <span>@{comment.user?.username}</span>
                        <span>• {formatTimeAgo(comment.createdAt)}</span>
                      </div>

                      {comment.post?.user?.username && (
                        <span className="inline-block text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-md font-semibold mb-2">
                          @{comment.post.user.username} 님에게 답글
                        </span>
                      )}

                      <p className="text-[14.5px] font-medium leading-relaxed text-base-content whitespace-pre-wrap">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : isLikesLoading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-md text-primary"></span>
          </div>
        ) : likedPosts.length === 0 ? (
          <div className="py-20 text-center text-base-content/40">
            <p className="text-sm font-semibold">
              좋아요를 누른 게시글이 없습니다.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-base-300">
            {likedPosts.map((post) => (
              <PostItem key={post._id} post={post} />
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        firstName={firstName}
        setFirstName={setFirstName}
        lastName={lastName}
        setLastName={setLastName}
        bio={bio}
        setBio={setBio}
        location={location}
        setLocation={setLocation}
        onSave={handleSaveProfile}
        isPending={updateProfileMutation.isPending}
      />
    </Layout>
  );
}
