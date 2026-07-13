import { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './Sidebar';
import { OnlineUsers } from './OnlineUsers';

export const Layout = ({ children }) => {
  // 기본 width는 150px (대폭 축소). 사용자 설정 기억을 위해 localStorage 연동.
  const [onlineWidth, setOnlineWidth] = useState(() => {
    const saved = localStorage.getItem('online-panel-width');
    return saved !== null ? parseInt(saved, 10) : 150;
  });
  const [isDragging, setIsDragging] = useState(false);
  
  // 드래그 시작 시점의 마우스 좌표와 패널 폭을 기록할 Refs
  const startX = useRef(0);
  const startWidth = useRef(0);
  
  // 브라우저 리사이즈 시 접혔다가 넓어질 때 복원할 너비 보존 Ref
  const lastWidth = useRef(onlineWidth);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    startX.current = e.clientX;
    startWidth.current = onlineWidth;
    setIsDragging(true);
  }, [onlineWidth]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX.current;
    const newWidth = startWidth.current - deltaX;
    const clamped = Math.max(0, Math.min(300, newWidth));
    const finalWidth = clamped < 8 ? 0 : clamped;
    setOnlineWidth(finalWidth);
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // 유저가 너비를 수동으로 늘릴 때, 0이 아닌 값을 lastWidth에 기억
  useEffect(() => {
    if (onlineWidth > 0) {
      lastWidth.current = onlineWidth;
    }
  }, [onlineWidth]);

  // 창 크기에 따라 우측 패널을 자동으로 여닫는 반응형 이펙트
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      // 화면이 1150px 미만으로 작아지면 중앙 영역(메인 피드)의 가독성 확보를 위해 자동 0px 접기
      if (w < 1150) {
        setOnlineWidth(0);
      } else if (w >= 1200 && lastWidth.current > 0) {
        // 화면이 1200px 이상으로 넓어지면 접히기 직전에 설정되어 있던 너비로 자동 복원
        setOnlineWidth(lastWidth.current);
      }
    };

    window.addEventListener('resize', handleResize);
    // 최초 렌더 시 1회 크기 검사 적용
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.classList.add('select-none', 'cursor-col-resize');
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.classList.remove('select-none', 'cursor-col-resize');
      localStorage.setItem('online-panel-width', onlineWidth.toString());
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.classList.remove('select-none', 'cursor-col-resize');
    };
  }, [isDragging, handleMouseMove, handleMouseUp, onlineWidth]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex justify-center w-full">
      <div className="flex w-full max-w-screen-2xl relative pb-16 md:pb-0 px-2 sm:px-4">
        {/* Left Column: Sidebar */}
        <Sidebar />

        {/* Middle Column: Main Content (max-w-2xl 제한을 풀어 가로로 시원하게 확장) */}
        <main className="flex-1 border-r border-slate-800 min-h-screen min-w-0 bg-slate-950/10">
          {children}
        </main>

        {/* Drag Resizable Handle (0px일 때도 잡고 늘릴 수 있게 z-index 및 얇은 여백 지정) */}
        <div
          onMouseDown={handleMouseDown}
          className={`hidden lg:block w-2 hover:bg-sky-500/50 active:bg-sky-500 cursor-col-resize shrink-0 transition duration-150 z-30 relative ${
            isDragging ? 'bg-sky-500' : 'bg-slate-850/60'
          }`}
          style={{
            marginRight: '-4px',
            marginLeft: '-4px'
          }}
          title="드래그하여 온라인 사용자 패널 크기 조절"
        />

        {/* Right Column: Online Users */}
        <OnlineUsers width={onlineWidth} />
      </div>
    </div>
  );
};
