/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, MessageSquare, ArrowLeft, Edit3 } from 'lucide-react';
import { Layout } from '../components/Layout';
import {
  useUserProfile,
  useCurrentUser,
  useFollowUser,
  useUpdateProfile
} from '../hooks/useUserProfile';
import { useUserPosts, useUserLikedPosts } from '../hooks/usePosts';
import { useUserComments } from '../hooks/useComments';
import { PostItem } from '../components/PostItem';
import { EditProfileModal } from '../components/EditProfileModal';
import { formatTimeAgo } from '../utils/formatTimeAgo';

export default function Profile() {
  const { username } = useParams();
  const navigate = useNavigate();

  // State & Data
  const { data: userProfile, isLoading: isProfileLoading } = useUserProfile(username);
  const { data: currentUser } = useCurrentUser();
  const followMutation = useFollowUser();
  const updateProfileMutation = useUpdateProfile();

  const [activeTab, setActiveTab] = useState('posts'); // 'posts', 'comments', or 'likes'
  const { data: userPosts = [], isLoading: isPostsLoading } = useUserPosts(username);
  const { data: userComments = [], isLoading: isCommentsLoading } = useUserComments(username);
  const { data: likedPosts = [], isLoading: isLikesLoading } = useUserLikedPosts(username);

  // Edit Profile States
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    if (userProfile) {
      setFirstName(userProfile.firstName || '');
      setLastName(userProfile.lastName || '');
      setBio(userProfile.bio || '');
      setLocation(userProfile.location || '');
    }
  }, [userProfile]);

  if (isProfileLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-40">
          <span className="loading loading-spinner loading-lg text-sky-500"></span>
        </div>
      </Layout>
    );
  }

  if (!userProfile) {
    return (
      <Layout>
        <div className="text-center py-40">
          <p className="text-slate-500 font-bold mb-2">사용자를 찾을 수 없습니다.</p>
          <button onClick={() => navigate('/')} className="text-sky-500 hover:underline">
            홈으로 돌아가기
          </button>
        </div>
      </Layout>
    );
  }

  const isMe = currentUser?._id === userProfile._id;
  const following = currentUser?.following?.some((f) => {
    const followingId = typeof f === 'object' ? f._id : f;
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
      }
    );
  };

  const startDirectMessage = () => {
    navigate(
      `/messages?recipientId=${userProfile._id}&username=${userProfile.username}&firstName=${userProfile.firstName}&lastName=${userProfile.lastName}`
    );
  };

  const formattedJoinedDate = () => {
    if (!userProfile.createdAt) return '';
    const date = new Date(userProfile.createdAt);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
  };

  return (
    <Layout>
      {/* Header with Back button */}
      <header className="sticky top-0 z-10 flex items-center gap-6 px-4 py-3 bg-slate-950/70 border-b border-slate-800 backdrop-blur-md">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-slate-800 text-sky-500 active:scale-95 transition"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-black text-white leading-tight">
            {userProfile.firstName} {userProfile.lastName}
          </h1>
          <span className="text-xs text-slate-500">
            {activeTab === 'posts'
              ? `${userPosts.length} 트윗`
              : activeTab === 'comments'
              ? `${userComments.length} 답글`
              : `${likedPosts.length} 마음에 들어요`}
          </span>
        </div>
      </header>

      {/* Profile Info Card */}
      <div className="relative">
        {/* Banner */}
        <div className="h-44 bg-gradient-to-r from-sky-500 to-purple-600 relative border-b border-slate-800">
          {userProfile.bannerImage && (
            <img
              src={userProfile.bannerImage}
              alt="banner"
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Avatar and Action buttons row */}
        <div className="px-4 flex justify-between items-end relative mt-[-50px] mb-4">
          <img
            src={userProfile.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt="avatar"
            className="w-24 h-24 rounded-full object-cover border-4 border-slate-950 bg-slate-900"
          />

          <div className="flex gap-2.5 pb-2">
            {isMe ? (
              <button
                onClick={() => setEditModalOpen(true)}
                className="btn btn-sm rounded-full border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white font-bold px-5"
              >
                <Edit3 className="h-3.5 w-3.5 mr-1" />
                프로필 수정
              </button>
            ) : (
              <>
                {/* DM Button */}
                <button
                  onClick={startDirectMessage}
                  className="btn btn-circle btn-sm border border-slate-700 bg-slate-900 hover:bg-slate-800 text-sky-500"
                  title="메시지 보내기"
                >
                  <MessageSquare className="h-4.5 w-4.5" />
                </button>

                {/* Follow Button */}
                <button
                  onClick={handleFollowToggle}
                  className={`btn btn-sm rounded-full font-bold px-6 transition ${
                    following
                      ? 'bg-slate-850 hover:bg-red-500/10 hover:text-red-500 border border-slate-750 text-white hover:border-red-500/35'
                      : 'bg-white hover:bg-slate-100 border-none text-slate-950'
                  }`}
                >
                  {following ? '팔로잉' : '팔로우'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* User Info Texts */}
        <div className="px-4 space-y-3 mb-6">
          <div>
            <h2 className="text-xl font-black text-white leading-tight">
              {userProfile.firstName} {userProfile.lastName}
            </h2>
            <span className="text-sm text-slate-500">@{userProfile.username}</span>
          </div>

          {userProfile.bio && (
            <p className="text-sm text-slate-350 leading-relaxed whitespace-pre-wrap">
              {userProfile.bio}
            </p>
          )}

          <div className="flex flex-wrap gap-4 text-xs text-slate-500">
            {userProfile.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-slate-600" />
                <span>{userProfile.location}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0 text-slate-600" />
              <span>{formattedJoinedDate()} 가입</span>
            </div>
          </div>

          <div className="flex gap-4 text-xs">
            <span className="text-slate-400">
              <strong className="text-white font-bold mr-1">
                {userProfile.following ? userProfile.following.length : 0}
              </strong>
              팔로잉
            </span>
            <span className="text-slate-400">
              <strong className="text-white font-bold mr-1">
                {userProfile.followers ? userProfile.followers.length : 0}
              </strong>
              팔로워
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('posts')}
          className={`flex-1 text-center py-3.5 font-bold text-sm transition ${
            activeTab === 'posts'
              ? 'text-sky-500 border-b-2 border-sky-500'
              : 'text-slate-500 hover:text-white'
          }`}
        >
          게시글
        </button>
        <button
          onClick={() => setActiveTab('comments')}
          className={`flex-1 text-center py-3.5 font-bold text-sm transition ${
            activeTab === 'comments'
              ? 'text-sky-500 border-b-2 border-sky-500'
              : 'text-slate-500 hover:text-white'
          }`}
        >
          댓글
        </button>
        <button
          onClick={() => setActiveTab('likes')}
          className={`flex-1 text-center py-3.5 font-bold text-sm transition ${
            activeTab === 'likes'
              ? 'text-sky-500 border-b-2 border-sky-500'
              : 'text-slate-500 hover:text-white'
          }`}
        >
          마음에 들어요
        </button>
      </div>

      {/* Feed list depending on selected tab */}
      <div className="pb-12">
        {activeTab === 'posts' ? (
          isPostsLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-md text-sky-500"></span>
            </div>
          ) : userPosts.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              <p className="text-sm font-semibold">작성한 게시글이 없습니다.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {userPosts.map((post) => (
                <PostItem key={post._id} post={post} />
              ))}
            </div>
          )
        ) : activeTab === 'comments' ? (
          isCommentsLoading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-md text-sky-500"></span>
            </div>
          ) : userComments.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              <p className="text-sm font-semibold">작성한 댓글이 없습니다.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60 border-t border-slate-800">
              {userComments.map((comment) => (
                <div key={comment._id} className="p-4 hover:bg-slate-900/10 transition duration-200">
                  {/* Parent Post Preview (흐리게 뒤로 보냄) */}
                  {comment.post ? (
                    <div className="flex gap-3 mb-3 relative pl-3 border-l-2 border-slate-800">
                      <img
                        src={comment.post.user?.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                        alt="avatar"
                        className="h-7 w-7 rounded-full object-cover shrink-0 opacity-60"
                      />
                      <div className="min-w-0 flex-1 opacity-60">
                        <div className="flex items-center gap-1.5 mb-0.5 text-[11px] text-slate-500">
                          <span className="font-bold text-slate-400">
                            {comment.post.user?.firstName} {comment.post.user?.lastName}
                          </span>
                          <span>@{comment.post.user?.username}</span>
                        </div>
                        <p className="text-xs text-slate-400 truncate">{comment.post.content}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-650 mb-2 italic">삭제된 게시글에 작성된 댓글입니다.</div>
                  )}

                  {/* My Comment (박스로 감싸며 강력하게 강조) */}
                  <div className="flex gap-3 mt-1 items-start bg-slate-900/50 border border-slate-800/80 p-4 rounded-2xl shadow-sm">
                    <img
                      src={comment.user?.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt="avatar"
                      className="h-10 w-10 rounded-full object-cover shrink-0 border border-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-1.5 text-xs text-slate-500">
                        <span className="font-bold text-white text-sm">
                          {comment.user?.firstName} {comment.user?.lastName}
                        </span>
                        <span>@{comment.user?.username}</span>
                        <span>• {formatTimeAgo(comment.createdAt)}</span>
                      </div>
                      
                      {comment.post?.user?.username && (
                        <span className="inline-block text-[10px] bg-sky-500/10 text-sky-400 px-2 py-0.5 rounded-md font-semibold mb-2">
                          @{comment.post.user.username} 님에게 답글
                        </span>
                      )}
                      
                      <p className="text-[14.5px] font-medium leading-relaxed text-slate-100 whitespace-pre-wrap">{comment.content}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : isLikesLoading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-md text-sky-500"></span>
          </div>
        ) : likedPosts.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <p className="text-sm font-semibold">좋아요를 누른 게시글이 없습니다.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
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
