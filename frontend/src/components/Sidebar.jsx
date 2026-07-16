import { NavLink, useNavigate } from "react-router-dom";
import { useAuth, UserButton } from "@clerk/clerk-react";
import { Home, Search, Bell, Mail, User, LogOut, Palette } from "lucide-react";
import { useCurrentUser } from "../hooks/useUserProfile";
import { Avatar } from "./Avatar";
import { useThemeStore, THEMES } from "../store/useThemeStore";
import { TwitterIcon } from "./TwitterIcon";

export const Sidebar = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const { theme, setTheme } = useThemeStore();

  const menuItems = [
    { name: "홈", path: "/", icon: Home },
    { name: "탐색", path: "/search", icon: Search },
    { name: "알림", path: "/notifications", icon: Bell },
    { name: "쪽지", path: "/messages", icon: Mail },
    {
      name: "프로필",
      path: currentUser ? `/user/${currentUser.username}` : "#",
      icon: User,
    },
  ];

  const handleSignOut = async () => {
    if (window.confirm("로그아웃 하시겠습니까?")) {
      await signOut();
      navigate("/auth");
    }
  };

  return (
    <aside className="fixed bottom-0 left-0 z-20 flex w-full py-2 border-t border-base-300 bg-base-100/90 backdrop-blur-md md:sticky md:top-0 md:bottom-auto md:h-screen md:w-48 lg:w-56 xl:w-64 md:flex-col md:border-t-0 md:border-r md:py-6 md:px-4">
      {/* Logo */}
      <div className="items-center hidden gap-3 px-3 mb-8 md:flex">
        <TwitterIcon className="w-8 h-8 text-primary" />
        <span className="text-xl font-black tracking-wider text-primary">
          Twit-clone
        </span>
      </div>

      {/* Nav Links */}
      <nav className="flex justify-around w-full md:flex-col md:gap-1 md:justify-start">
        {menuItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-4 px-4 py-3 rounded-full text-base font-bold transition-all duration-200 ${
                isActive
                  ? "text-primary bg-primary/10"
                  : "text-base-content hover:bg-base-200"
              }`
            }
          >
            <item.icon className="w-6 h-6 shrink-0" />
            <span className="hidden md:inline">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Theme Selector (Desktop Only) */}
      <div className="hidden mt-auto md:block">
        {/* 테마 선택 드롭다운 */}
        <div className="dropdown dropdown-top w-full">
          <div
            tabIndex={0}
            role="button"
            className="flex items-center w-full gap-3 px-4 py-3 rounded-full font-semibold text-base-content hover:bg-base-200 transition-all duration-200 cursor-pointer"
          >
            <Palette className="w-5 h-5 shrink-0 text-primary" />
            <div className="hidden md:flex flex-col items-start">
              <span className="text-sm font-bold leading-tight">테마 변경</span>
              <span className="text-xs text-base-content/60 leading-tight">
                {THEMES.find((t) => t.id === theme)?.labelKo ?? theme}
              </span>
            </div>
          </div>

          {/* 드롭다운 메뉴 */}
          <ul
            tabIndex={0}
            className="dropdown-content menu p-2 shadow-xl bg-base-200 rounded-2xl w-56 mb-2 border border-base-300 z-50"
          >
            <li className="menu-title px-2 py-1">
              <span className="text-xs font-bold text-base-content/50 uppercase tracking-widest">
                테마 선택
              </span>
            </li>
            {THEMES.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => setTheme(t.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-left transition-all duration-150 ${
                    theme === t.id
                      ? "bg-primary text-primary-content font-bold"
                      : "hover:bg-base-300 text-base-content"
                  }`}
                >
                  {/* 컬러 프리뷰 스와치 */}
                  <span className="flex gap-1 shrink-0">
                    <span
                      className="w-3 h-3 rounded-full border border-white/20"
                      style={{ backgroundColor: t.preview.bg }}
                    />
                    <span
                      className="w-3 h-3 rounded-full border border-white/20"
                      style={{ backgroundColor: t.preview.primary }}
                    />
                    <span
                      className="w-3 h-3 rounded-full border border-white/20"
                      style={{ backgroundColor: t.preview.text }}
                    />
                  </span>
                  <span className="text-sm font-semibold">
                    {t.emoji} {t.labelKo}
                  </span>
                  {theme === t.id && (
                    <span className="ml-auto text-xs opacity-80">✓</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Logout */}
        <button
          onClick={handleSignOut}
          className="flex items-center w-full gap-4 px-4 py-3 text-base font-bold text-error transition-all duration-200 rounded-full hover:bg-error/10 hover:text-error"
        >
          <LogOut className="w-6 h-6 shrink-0" />
          <span>로그아웃</span>
        </button>
      </div>

      {/* User profile section in Sidebar (Desktop Only) */}
      {currentUser && (
        <div className="items-center justify-between hidden px-2 pt-4 mt-4 border-t border-base-300 md:flex">
          <div className="flex items-center gap-3">
            <Avatar user={currentUser} size="h-10 w-10" />
            <div className="flex flex-col">
              <span className="text-sm font-bold text-base-content truncate max-w-30">
                {currentUser.firstName} {currentUser.lastName}
              </span>
              <span className="text-xs truncate text-base-content/60 max-w-30">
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
