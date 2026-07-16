import { useState } from "react";
import { SignIn, SignUp } from "@clerk/clerk-react";
import { useThemeStore } from "../store/useThemeStore";
import { TwitterIcon } from "../components/TwitterIcon";

// 테마별 Clerk UI 설정
const CLERK_APPEARANCE_BY_THEME = {
  dark: {
    colorPrimary: "#661ae6",
    colorBackground: "#1d232a",
    colorText: "#a6adbb",
    colorTextSecondary: "#6b7280",
  },
  light: {
    colorPrimary: "#570df8",
    colorBackground: "#ffffff",
    colorText: "#1f2937",
    colorTextSecondary: "#6b7280",
  },
  cupcake: {
    colorPrimary: "#65c3c8",
    colorBackground: "#faf7f5",
    colorText: "#291334",
    colorTextSecondary: "#65748b",
  },
  dracula: {
    colorPrimary: "#ff79c6",
    colorBackground: "#282a36",
    colorText: "#f8f8f2",
    colorTextSecondary: "#6272a4",
  },
  forest: {
    colorPrimary: "#1eb854",
    colorBackground: "#171212",
    colorText: "#eafaea",
    colorTextSecondary: "#8ba58b",
  },
};

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const { theme } = useThemeStore();

  const clerkVars = CLERK_APPEARANCE_BY_THEME[theme] || CLERK_APPEARANCE_BY_THEME.dark;

  const clerkAppearance = {
    variables: clerkVars,
    elements: {
      socialButtonsBlockButton: {
        backgroundColor: "#fce436",
        color: "#1f2937",
        border: "1px solid #e2e8f0",
        "&:hover": {
          backgroundColor: "orange",
        },
      },
      socialButtonsBlockButtonText: {
        color: "#1f2937",
        fontWeight: "600",
      },
    },
  };

  return (
    <div className="relative flex flex-col w-full min-h-screen overflow-hidden font-sans md:flex-row bg-base-100">
      {/* Background decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-secondary/10 blur-[120px] pointer-events-none"></div>

      {/* Left section - Branding */}
      <div className="flex flex-col items-center justify-center flex-1 p-8 border-b md:p-16 md:border-b-0 md:border-r border-base-300 bg-base-200/40 backdrop-blur-md">
        <div className="flex flex-col items-center max-w-md text-center md:text-left md:items-start">
          <div className="p-4 mb-6 bg-primary/10 rounded-3xl animate-pulse">
            <TwitterIcon className="w-16 h-16 text-primary" />
          </div>
          <h1 className="mb-4 text-4xl font-black leading-tight tracking-tight text-base-content md:text-6xl">
            Join now!!
          </h1>
          <p className="mb-6 text-lg leading-relaxed text-base-content/60">
            지금 전 세계에서 무슨 일이 일어나고 있는지 Twitter-Adv에서
            확인해보세요. 실시간 트렌드와 대화에 빠르게 합류하세요.
          </p>
        </div>
      </div>

      {/* Right section - Form */}
      <div className="flex flex-col items-center justify-center flex-1 p-8 overflow-y-auto bg-base-100/20 backdrop-blur-sm">
        <div className="flex flex-col items-center w-full max-w-md">
          {/* Clerk Component wrapper */}
          <div className="flex justify-center w-full p-6 border shadow-2xl bg-base-200/60 rounded-3xl border-base-300">
            {isSignUp ? (
              <SignUp
                signInUrl="/auth"
                forceRedirectUrl="/"
                appearance={clerkAppearance}
              />
            ) : (
              <SignIn
                signUpUrl="/auth"
                forceRedirectUrl="/"
                appearance={clerkAppearance}
              />
            )}
          </div>

          {/* Custom Toggle Sign In / Sign Up */}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="mt-6 text-sm font-semibold transition text-primary hover:opacity-80"
          >
            {isSignUp
              ? "이미 계정이 있으신가요? 로그인"
              : "아직 계정이 없으신가요? 가입하기"}
          </button>
        </div>
      </div>
    </div>
  );
}
