import { useState } from 'react';
import { SignIn, SignUp } from '@clerk/clerk-react';

const TwitterIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
  </svg>
);

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-slate-950 font-sans relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-sky-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none"></div>

      {/* Left section - Branding */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 md:p-16 border-b md:border-b-0 md:border-r border-slate-900 bg-slate-950/40 backdrop-blur-md">
        <div className="max-w-md text-center md:text-left flex flex-col items-center md:items-start">
          <div className="bg-sky-500/10 p-4 rounded-3xl mb-6 animate-pulse">
            <TwitterIcon className="h-16 w-16 text-sky-500" />
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white leading-tight tracking-tight mb-4">
            Join now!!
          </h1>
          <p className="text-lg text-slate-400 leading-relaxed mb-6">
            지금 전 세계에서 무슨 일이 일어나고 있는지 Twitter-Adv에서 확인해보세요.
            실시간 트렌드와 대화에 빠르게 합류하세요.
          </p>
        </div>
      </div>

      {/* Right section - Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-slate-950/20 backdrop-blur-sm overflow-y-auto">
        <div className="w-full max-w-md flex flex-col items-center">
          {/* Clerk Component wrapper */}
          <div className="w-full flex justify-center bg-slate-900/60 p-6 rounded-3xl border border-slate-800 shadow-2xl">
            {isSignUp ? (
              <SignUp
                signInUrl="/auth"
                forceRedirectUrl="/"
                appearance={{
                  variables: {
                    colorPrimary: '#0ea5e9',
                    colorBackground: '#0f172a',
                    colorText: '#f8fafc',
                    colorTextSecondary: '#94a3b8',
                  },
                  elements: {
                    socialButtonsBlockButton: {
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #e2e8f0',
                      '&:hover': {
                        backgroundColor: '#f1f5f9',
                      }
                    },
                    socialButtonsBlockButtonText: {
                      color: '#0f172a',
                      fontWeight: '600',
                    }
                  }
                }}
              />
            ) : (
              <SignIn
                signUpUrl="/auth"
                forceRedirectUrl="/"
                appearance={{
                  variables: {
                    colorPrimary: '#0ea5e9',
                    colorBackground: '#0f172a',
                    colorText: '#f8fafc',
                    colorTextSecondary: '#94a3b8',
                  },
                  elements: {
                    socialButtonsBlockButton: {
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #e2e8f0',
                      '&:hover': {
                        backgroundColor: '#f1f5f9',
                      }
                    },
                    socialButtonsBlockButtonText: {
                      color: '#0f172a',
                      fontWeight: '600',
                    }
                  }
                }}
              />
            )}
          </div>

          {/* Custom Toggle Sign In / Sign Up */}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="mt-6 text-sm font-semibold text-sky-500 hover:text-sky-400 transition"
          >
            {isSignUp
              ? '이미 계정이 있으신가요? 로그인'
              : '아직 계정이 없으신가요? 가입하기'}
          </button>
        </div>
      </div>
    </div>
  );
}
