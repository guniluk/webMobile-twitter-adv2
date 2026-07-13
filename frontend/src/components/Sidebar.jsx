import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth, UserButton } from '@clerk/clerk-react';
import {
  Home,
  Search,
  Bell,
  Mail,
  User,
  LogOut
} from 'lucide-react';

const TwitterIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
  </svg>
);
import { useCurrentUser } from '../hooks/useUserProfile';

export const Sidebar = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();

  const menuItems = [
    { name: '홈', path: '/', icon: Home },
    { name: '탐색', path: '/search', icon: Search },
    { name: '알림', path: '/notifications', icon: Bell },
    { name: '쪽지', path: '/messages', icon: Mail },
    {
      name: '프로필',
      path: currentUser ? `/user/${currentUser.username}` : '#',
      icon: User
    },
  ];

  const handleSignOut = async () => {
    if (window.confirm('로그아웃 하시겠습니까?')) {
      await signOut();
      navigate('/auth');
    }
  };

  return (
    <aside className="fixed bottom-0 left-0 z-20 flex w-full border-t border-slate-800 bg-slate-900/90 py-2 backdrop-blur-md md:sticky md:top-0 md:bottom-auto md:h-screen md:w-48 lg:w-56 xl:w-64 md:flex-col md:border-t-0 md:border-r md:py-6 md:px-4">
      {/* Logo */}
      <div className="hidden items-center gap-3 px-3 mb-8 md:flex">
        <TwitterIcon className="h-8 w-8 text-sky-500" />
        <span className="text-xl font-black tracking-wider text-sky-500">Twitter-Adv</span>
      </div>

      {/* Nav Links */}
      <nav className="flex w-full justify-around md:flex-col md:gap-2 md:justify-start">
        {menuItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-4 px-4 py-3 rounded-full text-base font-bold transition-all duration-200 hover:bg-slate-800 ${
                isActive ? 'text-sky-500' : 'text-slate-350'
              }`
            }
          >
            <item.icon className="h-6 w-6 shrink-0" />
            <span className="hidden md:inline">{item.name}</span>
          </NavLink>
        ))}

        {/* Logout (Desktop Only) */}
        <button
          onClick={handleSignOut}
          className="hidden w-full items-center gap-4 px-4 py-3 rounded-full text-base font-bold text-red-400 transition-all duration-200 hover:bg-slate-800/50 hover:text-red-300 md:flex mt-auto"
        >
          <LogOut className="h-6 w-6 shrink-0" />
          <span>로그아웃</span>
        </button>
      </nav>

      {/* User profile section in Sidebar (Desktop Only) */}
      {currentUser && (
        <div className="hidden mt-4 border-t border-slate-800 pt-4 items-center justify-between px-2 md:flex">
          <div className="flex items-center gap-3">
            <img
              src={currentUser.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
              alt="avatar"
              className="h-10 w-10 rounded-full object-cover border border-slate-700"
            />
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white truncate max-w-[120px]">
                {currentUser.firstName} {currentUser.lastName}
              </span>
              <span className="text-xs text-slate-500 truncate max-w-[120px]">
                @{currentUser.username}
              </span>
            </div>
          </div>
          <UserButton afterSignOutUrl="/auth" />
        </div>
      )}
    </aside>
  );
};
