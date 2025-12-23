import React, { useEffect, useState, useRef } from 'react';
import { TimerMode, TimerState } from '../types';
import { Play, Pause, RotateCcw, Monitor, Clock, List } from 'lucide-react';

interface TimerProps {
  state: TimerState;
  onStateChange: (newState: TimerState) => void;
  onTick: (seconds: number) => void;
  onFinish: (minutes: number) => void; // 接收分钟数
  currentTask: string;
  onOpenSidebar: () => void;
}

const Timer: React.FC<TimerProps> = ({ state, onStateChange, onTick, onFinish, currentTask, onOpenSidebar }) => {
  const [mode, setMode] = useState<TimerMode>(TimerMode.Pomodoro);
  const [totalTime, setTotalTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(25);

  // 【关键修复】使用 Ref 来追踪当前的自定义时间
  // 这样无论 setInterval 里的闭包多么“老旧”，它总能通过 ref 读到最新的设定值
  const durationRef = useRef(25); 

  // 当用户修改时间时，同步更新 ref
  useEffect(() => {
    durationRef.current = customMinutes;
  }, [customMinutes]);

  const isTimerActive = state !== TimerState.Idle;
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (state === TimerState.Running) {
      timerRef.current = setInterval(() => {
        if (mode === TimerMode.Pomodoro) {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              clearInterval(timerRef.current);
              
              // 倒计时结束，调用 onFinish，并传入 Ref 里存的真实时长
              // 使用 setTimeout 避免在渲染中更新父组件状态
              setTimeout(() => {
                  onFinish(durationRef.current); 
              }, 0);
              
              return 0;
            }
            return prev - 1;
          });
        } else {
          setStopwatchTime((prev) => prev + 1);
        }
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [state, mode, onFinish]); 

  useEffect(() => {
    if (mode === TimerMode.Stopwatch) {
      onTick(stopwatchTime);
    }
  }, [stopwatchTime, mode, onTick]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleReset = () => {
    onStateChange(TimerState.Idle);
    setTimeLeft(customMinutes * 60);
    setTotalTime(customMinutes * 60);
    setStopwatchTime(0);
  };

  const handleModeSwitch = (newMode: TimerMode) => {
    if (isTimerActive) return;

    onStateChange(TimerState.Idle);
    setMode(newMode);
    if (newMode === TimerMode.Pomodoro) {
      setTimeLeft(customMinutes * 60);
      setTotalTime(customMinutes * 60);
    } else {
      setStopwatchTime(0);
    }
  };

  const handleCustomTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.max(1, Math.min(180, parseInt(e.target.value) || 25));
    setCustomMinutes(val);
    
    // 如果是空闲状态，改数字时直接更新显示的时间
    if (state === TimerState.Idle && mode === TimerMode.Pomodoro) {
      setTimeLeft(val * 60);
      setTotalTime(val * 60);
    }
  };

  const progressPercent = mode === TimerMode.Pomodoro 
    ? ((totalTime - timeLeft) / totalTime) * 100 
    : 100;

  return (
    <div className="w-[95%] max-w-lg z-20 flex flex-col items-center">
      <div className="bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-xl shadow-theme-200/40 border border-white/60 py-5 px-7 flex flex-col items-center relative overflow-hidden w-full transition-all duration-300">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/80 to-transparent pointer-events-none"></div>

        {/* Mode Switch */}
        <div className="w-full flex justify-end items-center mb-2 z-10 relative">
             <div className={`flex gap-1 bg-gray-50/80 p-1 rounded-xl border border-white shadow-sm transition-opacity duration-300 ${isTimerActive ? 'opacity-60' : 'opacity-100'}`}>
                 <button 
                    disabled={isTimerActive}
                    onClick={() => handleModeSwitch(TimerMode.Pomodoro)} 
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === TimerMode.Pomodoro ? 'bg-white text-theme-500 shadow-sm ring-1 ring-gray-100' : 'text-gray-400 hover:text-gray-500'} ${isTimerActive ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                 >
                    <Clock size={12} />
                    <span>倒计时</span>
                 </button>
                 <button 
                    disabled={isTimerActive}
                    onClick={() => handleModeSwitch(TimerMode.Stopwatch)} 
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === TimerMode.Stopwatch ? 'bg-white text-theme-500 shadow-sm ring-1 ring-gray-100' : 'text-gray-400 hover:text-gray-500'} ${isTimerActive ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                 >
                    <Monitor size={12} />
                    <span>正计时</span>
                 </button>
             </div>
        </div>

        {/* Task Trigger */}
        <div className="w-full mb-4 flex items-center justify-center relative min-h-[48px] z-10">
           <button onClick={onOpenSidebar} className="relative w-full flex items-center justify-center group transition-all active:scale-[0.98]" title="打开任务列表">
              {currentTask ? (
                 <div className="text-base font-bold text-theme-700 bg-theme-50/80 px-4 py-3 rounded-2xl border border-theme-100 flex items-center justify-between shadow-sm w-full">
                    <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-theme-500 shadow-sm shrink-0">🎯</div>
                        <span className="truncate">{currentTask}</span>
                    </div>
                    <List size={18} className="text-theme-300 ml-2 shrink-0" />
                 </div>
              ) : (
                 <div className="text-base font-bold text-gray-400 bg-gray-50/50 px-4 py-3 rounded-2xl border-2 border-dashed border-gray-100 flex items-center justify-between w-full hover:bg-gray-50 hover:border-theme-200 transition-colors">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 shrink-0">✨</div>
                        <span>点击选择专注任务</span>
                    </div>
                    <List size={18} className="text-gray-300 ml-2 shrink-0" />
                 </div>
              )}
           </button>
        </div>

        {/* Time Display */}
        <div className="relative z-10">
            <div className="text-[5rem] font-sans font-bold text-gray-800 tracking-tight tabular-nums mt-1 mb-1 leading-[0.9] select-none drop-shadow-sm">
                {mode === TimerMode.Pomodoro ? formatTime(timeLeft) : formatTime(stopwatchTime)}
            </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden mb-8 mt-4 relative z-10">
            <div className="h-full bg-gradient-to-r from-theme-300 to-theme-500 rounded-full transition-all duration-1000 ease-linear shadow-[0_0_10px_var(--theme-300)]" style={{ width: `${progressPercent}%` }}></div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-6 z-10 w-full justify-center mb-2">
            {state === TimerState.Idle && mode === TimerMode.Pomodoro ? (
                 <div className="flex items-center justify-between w-full gap-4">
                     <div className="flex-1 flex items-center gap-2 text-lg font-bold text-gray-500 bg-gray-50 px-5 py-3 rounded-2xl border border-gray-200 shadow-inner">
                        <input type="number" value={customMinutes} onChange={handleCustomTimeChange} className="w-full text-center bg-transparent focus:outline-none text-theme-600 font-bold" />
                        <span className="text-xs text-gray-400 uppercase tracking-wider">MIN</span>
                    </div>
                     <button onClick={() => onStateChange(TimerState.Running)} className="flex-1 h-14 flex items-center justify-center rounded-2xl bg-gradient-to-br from-theme-400 to-theme-600 text-white shadow-lg shadow-theme-200 hover:shadow-xl hover:translate-y-[-2px] transition-all active:scale-95 group">
                        <span className="font-bold mr-1">开始</span>
                        <Play size={20} fill="currentColor" className="opacity-90" />
                    </button>
                 </div>
            ) : (
                <>
                    <button onClick={handleReset} className="w-14 h-14 flex items-center justify-center rounded-2xl text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors">
                        <RotateCcw size={22} />
                    </button>
                    <button onClick={() => onStateChange(state === TimerState.Running ? TimerState.Paused : TimerState.Running)} className="w-20 h-20 flex items-center justify-center rounded-[2.5rem] bg-gradient-to-br from-theme-400 to-theme-600 text-white shadow-2xl shadow-theme-300/50 hover:shadow-theme-400/60 hover:scale-105 transition-all active:scale-95 border-[4px] border-white/20">
                        {state === TimerState.Running ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                    </button>
                    <div className="w-14"></div> 
                </>
            )}
        </div>
      </div>
    </div>
  );
};

export default Timer;