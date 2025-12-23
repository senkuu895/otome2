import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { DEFAULT_SETTINGS, AppSettings, Task, Note, DailyStat, TimerState, TabId, History } from './types';
import CharacterDisplay from './components/CharacterDisplay';
import Timer from './components/Timer';
import ToolsPanel from './components/ToolsPanel';
import { useSound } from './hooks/useSound';
import { getRandomAudio, AudioType } from './utils/db'; 
import { FileText, BarChart, Settings, Home, Headphones, User, X, Plus, Check, Trash2 } from 'lucide-react';

const getLocalDate = () => {
    const now = new Date();
    return now.toLocaleDateString('en-CA'); // YYYY-MM-DD
};

const generatePalette = (hex: string) => {
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  };
  const rgb = hexToRgb(hex);
  const mix = (c: number, m: number, w: number) => Math.round(c + (m - c) * w);
  const generateShade = (weight: number) => {
    const target = weight > 0 ? 255 : 0;
    const w = Math.abs(weight);
    return `${mix(rgb.r, target, w)}, ${mix(rgb.g, target, w)}, ${mix(rgb.b, target, w)}`;
  };
  return {
    '--theme-50': `rgb(${generateShade(0.95)})`,
    '--theme-100': `rgb(${generateShade(0.9)})`,
    '--theme-200': `rgb(${generateShade(0.75)})`,
    '--theme-300': `rgb(${generateShade(0.6)})`,
    '--theme-400': `rgb(${generateShade(0.3)})`,
    '--theme-500': `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`, 
    '--theme-600': `rgb(${generateShade(-0.1)})`,
    '--theme-700': `rgb(${generateShade(-0.3)})`,
    '--theme-800': `rgb(${generateShade(-0.5)})`,
    '--theme-900': `rgb(${generateShade(-0.7)})`,
  } as React.CSSProperties;
};

// 背景音文件配置
const SOUND_FILES: Record<string, string> = {
    white: 'sounds/white.mp3',
    rain: 'sounds/rain.mp3',
    fire: 'sounds/fire.mp3',
    night: 'sounds/night.mp3',
    cafe: 'sounds/cafe.mp3',
    cat: 'sounds/cat.mp3',
    forest: 'sounds/forest.mp3',
    ocean: 'sounds/ocean.mp3',
};

const App: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  
  const [stats, setStats] = useState<DailyStat>({ pomodoros: 0, totalMinutes: 0, date: getLocalDate() });
  const [history, setHistory] = useState<History>([]);
  const [streak, setStreak] = useState(0);

  const [timerState, setTimerState] = useState<TimerState>(TimerState.Idle);
  const [currentTask, setCurrentTask] = useState('');
  const [dialogue, setDialogue] = useState('');
  const [isTalking, setIsTalking] = useState(false);
  const [statusText, setStatusText] = useState('Waiting...');
  const { playBeep } = useSound();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [newTaskInput, setNewTaskInput] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('focus');

  // --- 背景氛围音全局逻辑 ---
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const [activeSoundId, setActiveSoundId] = useState<string | null>(null);
  const [ambientVolume, setAmbientVolume] = useState(0.5);

  const toggleAmbientSound = useCallback((type: string) => {
    if (activeSoundId === type) {
        if (ambientAudioRef.current) {
            ambientAudioRef.current.pause();
            ambientAudioRef.current = null;
        }
        setActiveSoundId(null);
        return;
    }

    if (ambientAudioRef.current) ambientAudioRef.current.pause();

    const filePath = SOUND_FILES[type];
    if (filePath) {
        const audio = new Audio(filePath);
        audio.loop = true;
        audio.volume = ambientVolume;
        audio.play().catch(e => console.error("背景音播放失败:", e));
        ambientAudioRef.current = audio;
        setActiveSoundId(type);
    }
  }, [activeSoundId, ambientVolume]);

  const handleAmbientVolumeChange = useCallback((newVol: number) => {
    setAmbientVolume(newVol);
    if (ambientAudioRef.current) {
        ambientAudioRef.current.volume = newVol;
    }
  }, []);

  useEffect(() => {
    const loadData = () => {
      try {
        const savedSettings = localStorage.getItem('otome_settings');
        const savedTasks = localStorage.getItem('otome_tasks');
        const savedNotes = localStorage.getItem('otome_notes');
        const savedStats = localStorage.getItem('otome_stats');
        const savedHistory = localStorage.getItem('otome_history'); 
        const savedStreak = localStorage.getItem('otome_streak');

        if (savedSettings) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
        if (savedTasks) setTasks(JSON.parse(savedTasks));
        if (savedNotes) setNotes(JSON.parse(savedNotes));
        if (savedHistory) setHistory(JSON.parse(savedHistory));
        
        const today = getLocalDate();
        if (savedStats) {
           const parsedStats = JSON.parse(savedStats);
           if (parsedStats.date === today) {
               setStats(parsedStats);
           } else {
               setStats({ pomodoros: 0, totalMinutes: 0, date: today });
           }
        }
        if (savedStreak) setStreak(JSON.parse(savedStreak));
      } catch (e) {
        console.error("Failed to load data", e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem('otome_settings', JSON.stringify(settings));
    localStorage.setItem('otome_tasks', JSON.stringify(tasks));
    localStorage.setItem('otome_notes', JSON.stringify(notes));
    localStorage.setItem('otome_stats', JSON.stringify(stats));
    localStorage.setItem('otome_history', JSON.stringify(history)); 
    localStorage.setItem('otome_streak', JSON.stringify(streak));
  }, [settings, tasks, notes, stats, history, streak, isLoaded]);

  useEffect(() => {
      if(isLoaded) {
          setDialogue(`欢迎回来，${settings.userName}。`);
          setStatusText('Waiting to start...');
      }
  }, [isLoaded]);

  const playCustomAudio = async (type: AudioType) => {
      try {
          const blob = await getRandomAudio(type);
          if (blob) {
              const url = URL.createObjectURL(blob);
              const audio = new Audio(url);
              audio.volume = 1.0;
              audio.play().catch(err => console.error("Auto-play failed:", err));
              audio.onended = () => URL.revokeObjectURL(url);
          }
      } catch (e) {
          console.error("Failed to play custom audio", e);
      }
  };

  const handleTimerFinish = useCallback((minutes: number) => {
    setTimerState(TimerState.Finished);
    playBeep();
    playCustomAudio('finish');

    setDialogue(settings.dialogues.end.replace('{name}', settings.userName));
    setIsTalking(true);
    setStatusText('Session Complete');
    
    const newDailyStats = {
        ...stats,
        pomodoros: stats.pomodoros + 1,
        totalMinutes: stats.totalMinutes + minutes 
    };
    setStats(newDailyStats);
    
    setHistory(prevHistory => {
        const today = getLocalDate();
        const existingDayIndex = prevHistory.findIndex(h => h.date === today);
        if (existingDayIndex >= 0) {
            const updated = [...prevHistory];
            updated[existingDayIndex] = newDailyStats;
            return updated;
        } else {
            return [...prevHistory, newDailyStats];
        }
    });
    
    if (stats.pomodoros === 0) setStreak(s => s + 1);
    setTimeout(() => setIsTalking(false), 3000);
  }, [settings, playBeep, stats]);

  const handleStateChange = (newState: TimerState) => {
    setTimerState(newState);
    if (newState === TimerState.Running) {
        setDialogue(settings.dialogues.start.replace('{name}', settings.userName));
        setIsTalking(true);
        setStatusText('Studying Together...');
        playCustomAudio('start');
        setTimeout(() => setIsTalking(false), 2000);
    } else if (newState === TimerState.Paused) {
        setDialogue(`怎么停下来了？${settings.userName}，遇到困难了吗？`);
        setStatusText('Paused');
    } else if (newState === TimerState.Idle) {
         setDialogue("准备好了吗？");
         setStatusText('Ready to start');
    }
  };

  const handleCharacterTap = () => {
    playCustomAudio('tap');
    const randomList = settings.dialogues.random;
    if (randomList && randomList.length > 0) {
        const randomLine = randomList[Math.floor(Math.random() * randomList.length)];
        setDialogue(randomLine.replace('{name}', settings.userName));
    } else {
        setDialogue(timerState === TimerState.Running ? "我在看着你哦，专心一点~" : "...");
    }
    setIsTalking(true);
    setTimeout(() => setIsTalking(false), 2000);
  };

  const handleTimerTick = (accumulatedSeconds: number) => {};

  const handleAddTask = () => {
    if (!newTaskInput.trim()) return;
    setTasks([...tasks, { id: Date.now().toString(), text: newTaskInput, completed: false }]);
    setNewTaskInput('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
    const taskText = tasks.find(t => t.id === id)?.text;
    if (currentTask === taskText) setCurrentTask('');
  };

  const selectTask = (text: string) => {
      setCurrentTask(text);
      setIsSidebarOpen(false);
  };

  const themeStyle = useMemo(() => generatePalette(settings.themeColor), [settings.themeColor]);

  if (!isLoaded) return <div className="h-screen w-screen flex items-center justify-center text-gray-300">Loading...</div>;

  return (
    <div style={{ ...themeStyle, backgroundImage: settings.backgroundImage ? `url(${settings.backgroundImage})` : undefined }} className={`h-[100dvh] w-screen overflow-hidden flex flex-col relative font-sans transition-all duration-500 ${settings.backgroundImage ? 'bg-cover bg-center bg-no-repeat' : 'bg-gradient-to-br from-theme-50 via-white to-theme-200'}`}>
      <div className="absolute inset-0 z-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>
      {!settings.backgroundImage && (
          <>
            <div className="absolute top-10 left-10 w-64 h-64 bg-theme-300/20 rounded-full blur-3xl opacity-40 animate-blob pointer-events-none"></div>
            <div className="absolute bottom-20 right-10 w-80 h-80 bg-theme-100/30 rounded-full blur-3xl opacity-40 animate-float pointer-events-none"></div>
          </>
      )}
      {settings.backgroundImage && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px] z-0 pointer-events-none"></div>
      )}
      <div className="flex-1 overflow-hidden relative z-10 flex flex-col">
          <div className={`flex-1 flex flex-col transition-opacity duration-300 ${activeTab === 'focus' ? 'opacity-100 pointer-events-auto' : 'hidden opacity-0 pointer-events-none'}`}>
              <div className="h-[35%] shrink-0 z-10 w-full flex items-center justify-center pb-1 pt-16">
                 <CharacterDisplay 
                    charImage={settings.customImage}
                    charName={settings.characterName}
                    userImage={settings.userImage}
                    userName={settings.userName}
                    dialogue={dialogue}
                    onTap={handleCharacterTap}
                    isTalking={isTalking}
                    statusText={statusText}
                 />
              </div>
              <div className="flex-1 flex flex-col items-center justify-start pt-4 z-20 px-2 overflow-y-auto scrollbar-hide">
                 <Timer 
                    state={timerState}
                    onStateChange={handleStateChange}
                    onTick={handleTimerTick}
                    onFinish={handleTimerFinish}
                    currentTask={currentTask}
                    onOpenSidebar={() => setIsSidebarOpen(true)}
                />
                <div className="h-24 shrink-0"></div>
              </div>
          </div>
          {activeTab !== 'focus' && (
             <div className="absolute inset-0 z-20">
                <ToolsPanel 
                    activeTab={activeTab}
                    notes={notes}
                    setNotes={setNotes}
                    settings={settings}
                    setSettings={setSettings}
                    stats={stats}
                    setStats={setStats} // 新增传值支持导入
                    history={history}
                    setHistory={setHistory} // 新增传值支持导入
                    streak={streak}
                    setStreak={setStreak} // 新增传值支持导入
                    activeSoundId={activeSoundId}
                    ambientVolume={ambientVolume}
                    onToggleSound={toggleAmbientSound}
                    onVolumeChange={handleAmbientVolumeChange}
                />
             </div>
          )}
      </div>

      <div className={`fixed inset-0 z-[60] transition-visibility duration-300 ${isSidebarOpen ? 'visible' : 'invisible'}`}>
          <div className={`absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`} onClick={() => setIsSidebarOpen(false)} />
          <div className={`absolute top-0 right-0 h-full w-[85%] max-w-sm bg-white/95 backdrop-blur-xl shadow-2xl transition-transform duration-300 ease-out flex flex-col ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-800">待办任务</h2>
                  <button onClick={() => setIsSidebarOpen(false)} className="p-2 rounded-full hover:bg-gray-100 text-gray-500"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <div className="flex gap-2 mb-6">
                      <input type="text" value={newTaskInput} onChange={(e) => setNewTaskInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTask()} placeholder="添加新任务..." className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-theme-300 focus:bg-white transition-colors" />
                      <button onClick={handleAddTask} className="bg-theme-500 text-white p-3 rounded-xl shadow-lg shadow-theme-200 active:scale-95 transition-transform"><Plus size={20} /></button>
                  </div>
                  {tasks.length === 0 && <div className="text-center py-10 text-gray-400"><p>暂无任务</p><p className="text-xs mt-1">添加一个开始专注吧~</p></div>}
                  {tasks.map(task => (
                      <div key={task.id} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex items-center gap-3 group">
                           <button onClick={() => toggleTask(task.id)} className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all flex-shrink-0 ${task.completed ? 'bg-gray-200 border-gray-200 text-white' : 'border-gray-300 text-transparent hover:border-theme-300'}`}><Check size={14} strokeWidth={4} /></button>
                           <div className="flex-1 min-w-0"><p className={`font-bold truncate ${task.completed ? 'text-gray-400 line-through' : 'text-gray-700'}`}>{task.text}</p></div>
                           {!task.completed && <button onClick={() => selectTask(task.text)} className="px-3 py-1.5 text-xs font-bold text-theme-500 bg-theme-50 rounded-lg hover:bg-theme-100 transition-colors">专注</button>}
                           <button onClick={() => deleteTask(task.id)} className="text-gray-300 hover:text-red-400 transition-colors"><Trash2 size={18} /></button>
                      </div>
                  ))}
              </div>
          </div>
      </div>

      <div className="shrink-0 z-50 bg-white/95 backdrop-blur-xl border-t border-white/50 safe-area-bottom shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.05)]">
         <div className="flex justify-around items-center h-[60px] max-w-lg mx-auto">
             <button onClick={() => setActiveTab('focus')} className={`flex flex-col items-center justify-center w-full h-full gap-1 active:scale-95 transition-all ${activeTab === 'focus' ? 'text-theme-500' : 'text-gray-400 hover:text-gray-500'}`}><Home size={22} strokeWidth={activeTab === 'focus' ? 2.5 : 2} /><span className="text-[10px] font-bold">专注</span></button>
             <button onClick={() => setActiveTab('memo')} className={`flex flex-col items-center justify-center w-full h-full gap-1 active:scale-95 transition-all ${activeTab === 'memo' ? 'text-theme-500' : 'text-gray-400 hover:text-gray-500'}`}><FileText size={22} strokeWidth={activeTab === 'memo' ? 2.5 : 2} /><span className="text-[10px] font-bold">便签</span></button>
             <button onClick={() => setActiveTab('sounds')} className={`flex flex-col items-center justify-center w-full h-full gap-1 active:scale-95 transition-all ${activeTab === 'sounds' ? 'text-theme-500' : 'text-gray-400 hover:text-gray-500'}`}><Headphones size={22} strokeWidth={activeTab === 'sounds' ? 2.5 : 2} /><span className="text-[10px] font-bold">氛围</span></button>
             <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center justify-center w-full h-full gap-1 active:scale-95 transition-all ${activeTab === 'stats' ? 'text-theme-500' : 'text-gray-400 hover:text-gray-500'}`}><BarChart size={22} strokeWidth={activeTab === 'stats' ? 2.5 : 2} /><span className="text-[10px] font-bold">统计</span></button>
             <button onClick={() => setActiveTab('settings')} className={`flex flex-col items-center justify-center w-full h-full gap-1 active:scale-95 transition-all ${activeTab === 'settings' ? 'text-theme-500' : 'text-gray-400 hover:text-gray-500'}`}><User size={22} strokeWidth={activeTab === 'settings' ? 2.5 : 2} /><span className="text-[10px] font-bold">我的</span></button>
         </div>
      </div>
    </div>
  );
};

export default App;