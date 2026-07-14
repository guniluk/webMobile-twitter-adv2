import { useOnlineStore } from '../store/onlineStore';

export const Avatar = ({ 
  user, 
  size = 'h-10 w-10', 
  showStatus = true, 
  className = '',
  onClick
}) => {
  const onlineIds = useOnlineStore((state) => state.onlineIds);
  const isOnline = user?._id ? onlineIds.includes(user._id) : false;
  
  const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';
  const imageUrl = user?.profilePicture || defaultAvatar;

  // 아바타 크기에 따른 상태 표시기 크기 및 테두리 두께 설정
  let badgeSize = 'h-3 w-3';
  let badgeOffset = 'bottom-0 right-0 border-2';

  if (size.includes('h-16') || size.includes('w-16') || size.includes('h-20') || size.includes('w-20') || size.includes('h-24') || size.includes('w-24')) {
    badgeSize = 'h-4 w-4';
    badgeOffset = 'bottom-0.5 right-0.5 border-2';
  } else if (size.includes('h-32') || size.includes('w-32')) {
    badgeSize = 'h-6 w-6';
    badgeOffset = 'bottom-1 right-1 border-3';
  }

  return (
    <div className={`relative shrink-0 ${size} ${className}`} onClick={onClick}>
      <img
        src={imageUrl}
        alt={user?.username ? `${user.username}'s avatar` : 'avatar'}
        className="h-full w-full rounded-full object-cover border border-slate-800/80"
      />
      {showStatus && user?._id && (
        <span 
          className={`absolute ${badgeOffset} ${badgeSize} rounded-full border-slate-950 transition-all duration-300 ${
            isOnline ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-slate-500'
          }`}
          title={isOnline ? '온라인' : '오프라인'}
        />
      )}
    </div>
  );
};
