import React, { useState } from 'react';
import { abbreviateName } from '../../utils/format';

const SIZES = {
  sm: { box: 'w-8 h-8 text-[11px]', dot: 'w-2.5 h-2.5' },
  md: { box: 'w-10 h-10 text-sm', dot: 'w-3 h-3' },
  lg: { box: 'w-12 h-12 text-base', dot: 'w-3.5 h-3.5' },
};

type Props = {
  participant?: { name?: string; avatar_url?: string; is_online?: boolean } | null;
  size?: keyof typeof SIZES;
  showPresence?: boolean;
};

export const ChatAvatar: React.FC<Props> = ({ participant, size = 'md', showPresence = true }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const { box, dot } = SIZES[size];
  const showImage = !!participant?.avatar_url && !imageFailed;

  return (
    <div className="relative shrink-0">
      <div className={`${box} rounded-full overflow-hidden bg-indigo-600 text-white font-bold uppercase flex items-center justify-center`}>
        {showImage ? (
          <img
            src={participant!.avatar_url}
            alt={participant?.name ?? ''}
            className="w-full h-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          abbreviateName(participant?.name)
        )}
      </div>
      {showPresence && participant?.is_online === true && (
        <span className={`${dot} absolute bottom-0 right-0 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0b101b]`} />
      )}
    </div>
  );
};
