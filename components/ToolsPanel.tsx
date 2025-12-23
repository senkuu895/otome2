import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Trash2, Plus, Layout, User, Wind, CloudRain, Activity, Flame, Moon, Music, Coffee, Trees, Waves, Repeat, Target, Award, ChevronDown, Download, Upload, AlertCircle, Mic, Play, Volume2, History as HistoryIcon, Sliders } from 'lucide-react';
import { Note, AppSettings, DailyStat, PRESET_THEMES, TabId, History } from '../types';
import MiniActivityChart from './MiniActivityChart';
import { addAudio, getAudioCount, getRandomAudio, clearAudios, AudioType } from '../utils/db';

interface ToolsPanelProps {
  activeTab: TabId;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  stats: DailyStat; 
  setStats: React.Dispatch<React.SetStateAction<DailyStat>>;
  history: History; 
  setHistory: React.Dispatch<React.SetStateAction<History>>;
  streak: number;
  setStreak: React.Dispatch<React.SetStateAction<number>>;
  activeSoundId: string | null;
  ambientVolume: number;
  onToggleSound: (id: string) => void;
  onVolumeChange: (vol: number) => void;
}

const SOUND_CONFIG: Record<string, { label: string, icon: any, color: string, bg: string, shadow: string }> = {
    white:  { label: '白噪音', icon: Wind,      color: 'text-slate-600',  bg: 'bg-slate-50',    shadow: 'shadow-slate-200' },
    rain:   { label: '雨声',   icon: CloudRain, color: 'text-blue-500',   bg: 'bg-blue-50',     shadow: 'shadow-blue-200' },
    fire:   { label: '篝火',   icon: Flame,     color: 'text-orange-500', bg: 'bg-orange-50',   shadow: 'shadow-orange-200' },
    night:  { label: '静夜',   icon: Moon,      color: 'text-indigo-500', bg: 'bg-indigo-50',   shadow: 'shadow-indigo-200' },
    cafe:   { label: '咖啡馆', icon: Coffee,    color: 'text-amber-600',  bg: 'bg-amber-50',    shadow: 'shadow-amber-200' },
    cat:    { label: '猫咪',   icon: Music,     color: 'text-pink-500',   bg: 'bg-pink-50',     shadow: 'shadow-pink-200' },
    forest: { label: '森林',   icon: Trees,     color: 'text-emerald-500',bg: 'bg-emerald-50',  shadow: 'shadow-emerald-200' },
    ocean:  { label: '海浪',   icon: Waves,     color: 'text-cyan-500',   bg: 'bg-cyan-50',     shadow: 'shadow-cyan-200' },
};

const PlayingIndicator = ({ colorClass }: { colorClass: string }) => (
  <div className="flex items-end gap-[3px] h-3 mx-auto">
    <span className={`w-1 rounded-full animate-[music-bar_0.8s_ease-in-out_infinite] ${colorClass}`} style={{ animationDelay: '0s' }}></span>
    <span className={`w-1 rounded-full animate-[music-bar_1s_ease-in-out_infinite] ${colorClass}`} style={{ animationDelay: '0.2s' }}></span>
    <span className={`w-1 rounded-full animate-[music-bar_0.6s_ease-in-out_infinite] ${colorClass}`} style={{ animationDelay: '0.4s' }}></span>
    <style>{`
      @keyframes music-bar {
        0%, 100% { height: 4px; opacity: 0.5; }
        50% { height: 12px; opacity: 1; }
      }
    `}</style>
  </div>
);

const ToolsPanel: React.FC<ToolsPanelProps> = ({
  activeTab,
  notes,
  setNotes,
  settings,
  setSettings,
  stats,
  setStats,
  history,
  setHistory,
  streak,
  setStreak,
  activeSoundId,
  ambientVolume,
  onToggleSound,
  onVolumeChange
}) => {
  const [newNoteText, setNewNoteText] = useState('');
  const colorInputRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [showLevelDetails, setShowLevelDetails] = useState(false);
  const [showTotalStats, setShowTotalStats] = useState(false);
  const [tapAudioCount, setTapAudioCount] = useState(0);
  const [startAudioCount, setStartAudioCount] = useState(0);
  const [finishAudioCount, setFinishAudioCount] = useState(0);

  const refreshAudioCounts = async () => {
      setTapAudioCount(await getAudioCount('tap'));
      setStartAudioCount(await getAudioCount('start'));
      setFinishAudioCount(await getAudioCount('finish'));
  };

  useEffect(() => {
      refreshAudioCounts();
  }, []);

  const totalStats = useMemo(() => {
      return history.reduce((acc, day) => {
          return {
              pomodoros: acc.pomodoros + day.pomodoros,
              totalMinutes: acc.totalMinutes + day.totalMinutes
          };
      }, { pomodoros: 0, totalMinutes: 0 });
  }, [history]);

  const recentHistory = useMemo(() => {
      return [...history].reverse().slice(0, 5); 
  }, [history]);

  const addNote = () => {
    if (!newNoteText.trim()) return;
    setNotes([...notes, { id: Date.now().toString(), text: newNoteText, createdAt: Date.now() }]);
    setNewNoteText('');
  };

  const deleteNote = (id: string) => setNotes(notes.filter(n => n.id !== id));
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'character' | 'user' | 'background') => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 4 * 1024 * 1024) return alert("图片太大啦！请上传小于 4MB 的图片哦。");
        const reader = new FileReader();
        reader.onloadend = () => {
            if (type === 'character') setSettings({ ...settings, customImage: reader.result as string });
            else if (type === 'user') setSettings({ ...settings, userImage: reader.result as string });
            else if (type === 'background') setSettings({ ...settings, backgroundImage: reader.result as string });
        };
        reader.readAsDataURL(file);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: AudioType) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|m4a|aac|ogg)$/i)) return alert("请上传音频文件");
      if (file.size > 5 * 1024 * 1024) return alert("请上传小于 5MB 的文件");
      try {
          await addAudio(type, file);
          await refreshAudioCounts();
          alert("语音添加成功！");
      } catch (err) {
          console.error(err);
          alert("保存失败了，请重试");
      }
  };

  const handleAudioClear = async (type: AudioType) => {
      if(!window.confirm("确定要清空该类型的所有语音吗？")) return;
      await clearAudios(type);
      await refreshAudioCounts();
  };

  const previewAudio = async (type: AudioType) => {
      try {
          const blob = await getRandomAudio(type);
          if (!blob) return alert("还没上传音频哦");
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.volume = 1.0;
          audio.play().catch(e => console.error(e));
          audio.onended = () => URL.revokeObjectURL(url);
      } catch (e) {
          console.error("Preview failed", e);
      }
  };

  const handleExportData = () => {
      const dataToSave = { settings, notes, history, stats, exportedAt: new Date().toISOString() };
      const blob = new Blob([JSON.stringify(dataToSave, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `focusmate_backup_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const data = JSON.parse(event.target?.result as string);
              // 基本的数据完整性校验
              if (!data.settings || !data.history) {
                  throw new Error("无效的备份文件格式");
              }

              if (window.confirm("导入备份将覆盖当前所有数据（专注记录、设置、便签等），确定要继续吗？")) {
                  if (data.settings) setSettings(data.settings);
                  if (data.notes) setNotes(data.notes);
                  if (data.history) setHistory(data.history);
                  if (data.stats) setStats(data.stats);
                  if (data.streak !== undefined) setStreak(data.streak);
                  alert("数据导入成功！页面即将刷新以应用更改。");
                  window.location.reload();
              }
          } catch (err) {
              console.error(err);
              alert("导入失败：文件格式不正确或已损坏。");
          }
      };
      reader.readAsText(file);
      // 清空 input 方便下次选择同一文件
      if (importFileRef.current) importFileRef.current.value = '';
  };

  const levelInfo = useMemo(() => {
      const minutes = totalStats.totalMinutes;
      const levels = [
          { threshold: 0, title: '初次相遇', icon: '🌱', reward: '基础背景' },
          { threshold: 60, title: '渐入佳境', icon: '✨', reward: '解锁：雨声' },
          { threshold: 300, title: '心有灵犀', icon: '💖', reward: '解锁：海浪声' },
          { threshold: 1000, title: '彼此依赖', icon: '🌹', reward: '解锁：森林声' },
          { threshold: 3000, title: '灵魂共鸣', icon: '💍', reward: '解锁：限定相框' },
      ];
      let currentLevel = levels[0];
      let nextLevel = levels[1] || { threshold: 99999, title: 'MAX', icon: '👑', reward: '???' };
      for (let i = 0; i < levels.length; i++) {
          if (minutes >= levels[i].threshold) {
              currentLevel = levels[i];
              nextLevel = levels[i + 1] || { threshold: minutes * 2, title: 'MAX', icon: '👑', reward: 'End' };
          } else break;
      }
      const progress = Math.min(100, Math.max(0, ((minutes - currentLevel.threshold) / (nextLevel.threshold - currentLevel.threshold)) * 100));
      return { title: currentLevel.title, icon: currentLevel.icon, progress, nextGoal: nextLevel.threshold - minutes, nextReward: nextLevel.reward };
  }, [totalStats.totalMinutes]);

  const AudioUploader = ({ label, type, count }: { label: string, type: AudioType, count: number }) => (
    <div className="flex items-center justify-between bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm">
        <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${count > 0 ? 'bg-theme-100 border-theme-200 text-theme-500' : 'bg-gray-50 border-gray-200 text-gray-400'}`}>
                {count > 0 ? <Volume2 size={18} /> : <Mic size={18} />}
            </div>
            <div>
                <span className="text-xs font-bold text-gray-600 block">{label}</span>
                <span className="text-[10px] text-gray-400 block">{count > 0 ? `已添加 ${count} 条` : '默认静音'}</span>
            </div>
        </div>
        <div className="flex items-center gap-2">
             {count > 0 && <button onClick={() => previewAudio(type)} className="w-8 h-8 flex items-center justify-center rounded-full bg-theme-500 text-white shadow-md active:scale-95 transition-transform"><Play size={12} fill="currentColor" /></button>}
             <label className="cursor-pointer px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-xl text-xs font-bold text-gray-600 transition-colors">添加<input type="file" accept="audio/*" className="hidden" onChange={(e) => handleAudioUpload(e, type)} /></label>
             {count > 0 && <button onClick={() => handleAudioClear(type)} className="px-2 py-1.5 text-red-400 bg-red-50 rounded-xl hover:bg-red-100"><Trash2 size={14} /></button>}
        </div>
    </div>
  );

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-hide pb-24 pt-4 px-4 md:px-6">
        {activeTab === 'memo' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h2 className="text-xl font-bold text-gray-800 mb-4 px-1">随想便签</h2>
            <div className="relative">
               <textarea value={newNoteText} onChange={(e) => setNewNoteText(e.target.value)} placeholder="记录此刻的想法..." className="w-full p-4 pr-12 border-none bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-theme-200 resize-none text-sm h-32 placeholder:text-gray-400" />
               <button onClick={addNote} className="absolute bottom-3 right-3 p-2 rounded-xl text-white bg-theme-400 hover:bg-theme-500 transition-colors shadow-md"><Plus size={18} /></button>
            </div>
            <div className="grid grid-cols-1 gap-3">
               {notes.length === 0 && <div className="flex flex-col items-center justify-center py-12 text-gray-400/60"><p className="text-sm">还没有备忘录...</p></div>}
              {notes.map(note => (
                <div key={note.id} className="p-4 bg-white/90 rounded-2xl border border-gray-100 relative group text-sm text-gray-700 shadow-sm hover:shadow-md transition-shadow">
                  <p className="whitespace-pre-wrap leading-relaxed text-sm">{note.text}</p>
                  <p className="text-[10px] text-gray-300 mt-2 font-mono">{new Date(note.createdAt).toLocaleString()}</p>
                  <div className="absolute top-2 right-2"><button onClick={() => deleteNote(note.id)} className="text-gray-300 hover:text-red-400 p-1.5 hover:bg-red-50 rounded-full transition-colors"><Trash2 size={14} /></button></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'sounds' && (
            <div className="space-y-6 animate-in fade-in duration-300">
                <h2 className="text-xl font-bold text-gray-800 px-1">专注氛围</h2>
                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-6 text-white relative overflow-hidden shadow-lg mb-6">
                     <div className="relative z-10 flex flex-col items-center">
                         <h3 className="text-sm font-bold mb-4 flex items-center gap-2 opacity-90"><Activity size={16} /> 呼吸调节</h3>
                         <div className="relative w-20 h-20 flex items-center justify-center">
                              <div className="absolute inset-0 bg-white/20 rounded-full animate-[ping-slow_4s_ease-in-out_infinite]"></div>
                              <div className="w-16 h-16 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center text-[10px] font-bold animate-[pulse_4s_ease-in-out_infinite]">Relax</div>
                         </div>
                     </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pb-8">
                    {Object.entries(SOUND_CONFIG).map(([id, config]) => {
                         const isActive = activeSoundId === id;
                         const Icon = config.icon;
                         return (
                            <div key={id} className={`relative flex flex-col rounded-2xl border transition-all duration-300 overflow-hidden ${isActive ? `border-transparent ring-1 ring-white/50 ${config.bg} ${config.shadow} shadow-lg` : 'bg-white border-gray-100 hover:border-gray-200'}`}>
                                <button onClick={() => onToggleSound(id)} className="w-full p-4 flex flex-col items-center justify-center gap-2 z-10">
                                    <div className={`p-2 rounded-full transition-all duration-300 ${isActive ? 'bg-white/80 scale-110 shadow-sm' : 'bg-gray-50'}`}>
                                        <Icon size={isActive ? 22 : 20} className={isActive ? config.color : 'text-gray-400'} />
                                    </div>
                                    {isActive ? (
                                        <div className="flex flex-col items-center h-5 justify-end">
                                            <PlayingIndicator colorClass={config.color.replace('text-', 'bg-')} />
                                        </div>
                                    ) : (
                                        <span className="text-xs font-bold text-gray-500 h-5 flex items-center">{config.label}</span>
                                    )}
                                </button>
                                {isActive && (
                                    <div className="px-4 pb-3 pt-0 w-full animate-in slide-in-from-top-1 duration-300 fade-in">
                                        <div className="flex items-center gap-2">
                                            <Sliders size={10} className={`${config.color} opacity-60`} />
                                            <input 
                                                type="range" min="0" max="1" step="0.05" 
                                                value={ambientVolume}
                                                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                                                className="w-full h-1 bg-black/5 rounded-lg appearance-none cursor-pointer accent-gray-700"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                         );
                    })}
                </div>
            </div>
        )}

        {activeTab === 'stats' && (
           <div className="space-y-6 animate-in fade-in duration-300">
             <div className="flex items-center justify-between px-1"><h2 className="text-xl font-bold text-gray-800">数据中心</h2><button onClick={() => setShowTotalStats(!showTotalStats)} className="flex items-center gap-1 text-xs font-bold text-theme-500 bg-theme-50 px-3 py-1.5 rounded-full active:scale-95 transition-transform"><Repeat size={14} />{showTotalStats ? '显示今日' : '显示累计'}</button></div>
             <div onClick={() => setShowLevelDetails(!showLevelDetails)} className="bg-white/80 backdrop-blur-sm p-6 rounded-[2rem] border border-white/50 shadow-sm relative overflow-hidden active:scale-[0.98] transition-all cursor-pointer group">
                  <div className="relative z-10 flex items-center gap-5">
                       <div className="w-16 h-16 rounded-full border-[3px] border-white shadow-md overflow-hidden bg-gray-100 flex-shrink-0 group-hover:scale-110 transition-transform">{settings.userImage ? <img src={settings.userImage} alt="User" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300"><User /></div>}</div>
                       <div className="flex-1"><div className="flex items-center gap-2 mb-1"><span className="text-2xl animate-bounce">{levelInfo.icon}</span><h3 className="text-lg font-bold text-gray-800">{levelInfo.title}</h3></div><div className="text-xs font-bold text-gray-400 mb-2">距离下一级还差 {Math.floor(levelInfo.nextGoal)} 分钟</div><div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-theme-400 rounded-full transition-all duration-1000" style={{ width: `${levelInfo.progress}%` }}></div></div></div><div className={`text-gray-300 transition-transform duration-300 ${showLevelDetails ? 'rotate-180' : ''}`}><ChevronDown size={20} /></div>
                  </div>
             </div>
             <div className="w-full"><MiniActivityChart themeColor={settings.themeColor} history={history} /></div>
             <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 border border-white/50">
                 <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2"><HistoryIcon size={12} /> 近期记录</h3>
                 <div className="space-y-2">
                     {recentHistory.length === 0 && <p className="text-xs text-gray-300 text-center py-4">暂无数据，快去专注吧</p>}
                     {recentHistory.map((h, i) => (
                         <div key={i} className="flex justify-between items-center text-xs py-2 border-b border-gray-50 last:border-0">
                             <span className="text-gray-600 font-bold">{h.date}</span>
                             <div className="flex gap-3">
                                 <span className="text-theme-500 bg-theme-50 px-2 py-0.5 rounded">{h.pomodoros} 番茄</span>
                                 <span className="text-gray-400">{h.totalMinutes} min</span>
                             </div>
                         </div>
                     ))}
                 </div>
             </div>
           </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-8 text-sm animate-in fade-in duration-300">
            <h2 className="text-xl font-bold text-gray-800 mb-4 px-1">偏好设置</h2>
             <section className="space-y-4">
               <div className="flex items-center justify-between"><label className="text-xs font-bold text-gray-400 uppercase tracking-wider">角色 & 头像</label></div>
               <div className="grid grid-cols-1 gap-4">
                   <div className="flex items-center gap-4 bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm">
                      <div className="w-14 h-14 rounded-full overflow-hidden bg-gray-50 border border-gray-200 flex-shrink-0">{settings.userImage ? <img src={settings.userImage} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300"><User size={24} /></div>}</div>
                      <div className="flex-1"><span className="text-xs font-bold text-gray-400 uppercase block mb-1">你的头像</span><div className="flex gap-2"><label className="cursor-pointer px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-xl text-xs font-bold text-gray-600 transition-colors">更换<input type="file" accept="image/png, image/jpeg" className="hidden" onChange={(e) => handleImageUpload(e, 'user')} /></label></div></div>
                   </div>
                   <div className="flex items-center gap-4 bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm">
                      <div className="w-14 h-14 rounded-full overflow-hidden bg-gray-50 border border-gray-200 flex-shrink-0">{settings.customImage ? <img src={settings.customImage} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300"><User size={24} /></div>}</div>
                      <div className="flex-1"><span className="text-xs font-bold text-gray-400 uppercase block mb-1">他的头像</span><div className="flex gap-2"><label className="cursor-pointer px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-xl text-xs font-bold text-gray-600 transition-colors">更换<input type="file" accept="image/png, image/jpeg" className="hidden" onChange={(e) => handleImageUpload(e, 'character')} /></label></div></div>
                   </div>
               </div>
            </section>
            <section className="space-y-4">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">自定义互动台词</label>
                <div className="bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm space-y-4">
                    <p className="text-[10px] text-gray-400 mb-2">输入 {"{name}"} 可自动替换为你的名字。</p>
                    <div className="space-y-3 pb-3 border-b border-gray-100">
                        <div>
                             <span className="text-[10px] font-bold text-gray-400 block mb-1">开始专注时</span>
                             <input type="text" value={settings.dialogues.start} onChange={(e) => setSettings({...settings, dialogues: {...settings.dialogues, start: e.target.value}})} className="w-full bg-gray-50 border border-transparent focus:border-theme-300 focus:bg-white rounded-xl px-3 py-2 text-xs text-gray-700 transition-colors" />
                        </div>
                        <div>
                             <span className="text-[10px] font-bold text-gray-400 block mb-1">结束专注时</span>
                             <input type="text" value={settings.dialogues.end} onChange={(e) => setSettings({...settings, dialogues: {...settings.dialogues, end: e.target.value}})} className="w-full bg-gray-50 border border-transparent focus:border-theme-300 focus:bg-white rounded-xl px-3 py-2 text-xs text-gray-700 transition-colors" />
                        </div>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                        <span className="text-[10px] font-bold text-gray-400 block">点击时随机台词 ({settings.dialogues.random.length})</span>
                        {settings.dialogues.random.map((text, idx) => (
                            <div key={idx} className="flex gap-2 group">
                                <input type="text" value={text} onChange={(e) => { const newRandom = [...settings.dialogues.random]; newRandom[idx] = e.target.value; setSettings({...settings, dialogues: {...settings.dialogues, random: newRandom}}); }} className="flex-1 bg-gray-50 border border-transparent focus:border-theme-300 focus:bg-white rounded-xl px-3 py-2 text-xs text-gray-600 transition-colors" />
                                <button onClick={() => { const newRandom = settings.dialogues.random.filter((_, i) => i !== idx); setSettings({...settings, dialogues: {...settings.dialogues, random: newRandom}}); }} className="p-2 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={14} /></button>
                            </div>
                        ))}
                    </div>
                    <button onClick={() => { setSettings({...settings, dialogues: {...settings.dialogues, random: [...settings.dialogues.random, '']}}); }} className="w-full py-2 border border-dashed border-gray-300 text-gray-400 rounded-xl text-xs font-bold hover:border-theme-300 hover:text-theme-500 hover:bg-theme-50 transition-all flex items-center justify-center gap-1"><Plus size={14} /> 添加新台词</button>
                </div>
            </section>
            <section className="space-y-4">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">语音包设置 (本地存储)</label>
                <div className="space-y-3">
                    <AudioUploader label="点击角色语音" type="tap" count={tapAudioCount} />
                    <AudioUploader label="开始专注语音" type="start" count={startAudioCount} />
                    <AudioUploader label="结束专注语音" type="finish" count={finishAudioCount} />
                </div>
            </section>
            <section className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">称呼设置</label>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm"><label className="block text-gray-400 text-[10px] font-bold uppercase mb-1">他的名字</label><input type="text" value={settings.characterName} onChange={(e) => setSettings({...settings, characterName: e.target.value})} className="w-full font-bold text-gray-700 text-sm bg-transparent focus:outline-none border-b border-transparent focus:border-theme-300" /></div>
                    <div className="bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm"><label className="block text-gray-400 text-[10px] font-bold uppercase mb-1">你的名字</label><input type="text" value={settings.userName} onChange={(e) => setSettings({...settings, userName: e.target.value})} className="w-full font-bold text-gray-700 text-sm bg-transparent focus:outline-none border-b border-transparent focus:border-theme-300" /></div>
                </div>
            </section>
            <section className="space-y-3">
              <label className="block text-gray-400 text-xs font-bold uppercase tracking-wider">界面主题</label>
              <div className="flex flex-wrap gap-3 bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm">
                 {Object.entries(PRESET_THEMES).map(([name, color]) => (<button key={name} onClick={() => setSettings({...settings, themeColor: color})} className={`w-10 h-10 rounded-full border-4 shadow-sm transition-transform hover:scale-110 ${settings.themeColor === color ? 'border-gray-200 scale-110 ring-2 ring-gray-100 ring-offset-2' : 'border-white'}`} style={{ backgroundColor: color }} />))}
                 <div className="relative"><button onClick={() => colorInputRef.current?.click()} className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-blue-500 border-4 border-white shadow-sm hover:scale-110 transition-transform flex items-center justify-center"><Plus size={16} className="text-white drop-shadow-md" /></button><input ref={colorInputRef} type="color" value={settings.themeColor} onChange={(e) => setSettings({...settings, themeColor: e.target.value})} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" /></div>
              </div>
            </section>
            <section className="space-y-3">
               <label className="block text-gray-400 text-xs font-bold uppercase tracking-wider">背景图片</label>
               <div className="flex items-center justify-between bg-white/80 backdrop-blur-sm p-4 rounded-3xl border border-white/50 shadow-sm">
                    <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center overflow-hidden border border-gray-200">{settings.backgroundImage ? <img src={settings.backgroundImage} alt="BG" className="w-full h-full object-cover" /> : <Layout size={18} className="text-gray-400" />}</div><span className="text-xs font-bold text-gray-600">自定义全屏背景</span></div>
                    <div className="flex gap-2"><label className="cursor-pointer px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-xl text-xs font-bold text-gray-600 transition-colors">上传<input type="file" accept="image/png, image/jpeg" className="hidden" onChange={(e) => handleImageUpload(e, 'background')} /></label>{settings.backgroundImage && <button onClick={() => setSettings({...settings, backgroundImage: null})} className="px-3 py-1.5 text-xs text-red-400 bg-red-50 rounded-xl hover:bg-red-100">移除</button>}</div>
               </div>
            </section>
             <section className="space-y-3 pb-8 pt-4 border-t border-gray-100">
               <div className="grid grid-cols-2 gap-3">
                    <button onClick={handleExportData} className="flex-1 py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors border border-gray-200">
                        <Download size={14} /> 导出备份
                    </button>
                    <button onClick={() => importFileRef.current?.click()} className="flex-1 py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors border border-gray-200">
                        <Upload size={14} /> 导入备份
                        <input type="file" ref={importFileRef} accept=".json" className="hidden" onChange={handleImportData} />
                    </button>
               </div>
               <p className="text-[10px] text-gray-400 text-center mt-2 px-4">提示：导入备份将覆盖当前所有数据。建议定期导出备份以防意外丢失。</p>
            </section>
          </div>
        )}
    </div>
  );
};

export default ToolsPanel;