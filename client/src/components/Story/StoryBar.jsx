import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import StoryViewer from './StoryViewer';
import { HiPlus } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function StoryBar() {
  const { user } = useAuth();
  const [viewing, setViewing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const { data, refetch } = useQuery({
    queryKey: ['stories'],
    queryFn: () => api.get('/stories/feed').then(r => r.data),
  });
  const groups = data?.storyGroups || [];

  const uploadStory = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('media', file);
    try {
      await api.post('/stories', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Story posted!');
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      {/* Your story button */}
      <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="relative w-14 h-14 rounded-full"
        >
          <img
            src={user?.avatar}
            alt=""
            className="w-14 h-14 rounded-full object-cover border-2 border-white/10"
          />
          <div className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-[#080808] flex items-center justify-center ${uploading ? 'bg-gray-500' : 'bg-brand'}`}>
            {uploading
              ? <span className="w-2.5 h-2.5 border border-white/40 border-t-white rounded-full animate-spin" />
              : <HiPlus className="w-3 h-3 text-white" />
            }
          </div>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={uploadStory}
        />
        <span className="text-[11px] text-white/35">Your Story</span>
      </div>

      {/* Other stories */}
      {groups.map((g, i) => (
        <div
          key={g.user._id}
          className="flex flex-col items-center gap-1.5 flex-shrink-0 cursor-pointer"
          onClick={() => setViewing(i)}
        >
          <div className="story-gradient p-[2.5px] rounded-full">
            <div className="bg-[#080808] p-[2px] rounded-full">
              <img
                src={g.user.avatar}
                alt=""
                className="w-12 h-12 rounded-full object-cover"
              />
            </div>
          </div>
          <span className="text-[11px] text-white/50 truncate w-14 text-center">
            {g.user.username}
          </span>
        </div>
      ))}

      {/* Story viewer */}
      {viewing !== null && groups[viewing] && (
        <StoryViewer
          groups={groups}
          initialIdx={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}
