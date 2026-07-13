import { useUserSync } from '../hooks/useUserSync';
import { usePosts } from '../hooks/usePosts';
import { PostComposer } from '../components/PostComposer';
import { PostItem } from '../components/PostItem';
import { Layout } from '../components/Layout';
import { RefreshCw } from 'lucide-react';

export default function Home() {
  // Clerk 유저 정보를 MongoDB DB와 연동
  useUserSync();

  const { data: posts = [], isLoading, isRefetching, refetch } = usePosts();

  return (
    <Layout>
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-4 bg-slate-950/70 border-b border-slate-800 backdrop-blur-md">
        <h1 className="text-xl font-black text-white">홈</h1>
        <button
          onClick={() => refetch()}
          disabled={isLoading || isRefetching}
          className="p-2 rounded-full hover:bg-slate-800 text-sky-500 active:scale-95 transition disabled:opacity-55"
          title="새로고침"
        >
          <RefreshCw className={`h-5 w-5 ${isRefetching ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {/* Feed Area */}
      <div className="pb-12">
        {/* Post composer */}
        <PostComposer />

        {/* Post list */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-lg text-sky-500"></span>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-32 px-4">
            <p className="text-slate-500 font-bold mb-2">아직 게시글이 없습니다.</p>
            <p className="text-xs text-slate-650">첫 게시글을 남겨 트렌드를 시작해보세요!</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800 border-t border-slate-800">
            {posts.map((post) => (
              <PostItem key={post._id} post={post} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
