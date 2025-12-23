
import React, { useMemo } from 'react';
import { History } from '../types';

interface MiniActivityChartProps {
  themeColor: string;
  history: History;
}

const MiniActivityChart: React.FC<MiniActivityChartProps> = ({ themeColor, history }) => {
  // 处理数据：永远只显示最近 7 天（包含今天）
  const chartData = useMemo(() => {
    const days = [];
    const today = new Date();
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

    // 倒推7天
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // 在历史记录中查找这一天
      const found = history.find(h => h.date === dateStr);
      
      days.push({
        date: dateStr,
        label: i === 0 ? '今日' : weekDays[d.getDay()], // 显示周几，如果是今天显示"今日"
        minutes: found ? found.totalMinutes : 0, // 没数据填 0
      });
    }
    return days;
  }, [history]);

  // 计算最大值，用于归一化高度 (防止柱子超出)
  const maxMinutes = Math.max(...chartData.map(d => d.minutes), 60); // 最小刻度按60分钟算，避免全0时图表太难看

  return (
    <div className="bg-white/80 backdrop-blur-sm p-5 rounded-[2rem] border border-white/50 shadow-sm w-full">
      <div className="flex items-center justify-between mb-6">
         <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
            📊 本周专注趋势
         </h3>
         <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">近7日</span>
      </div>

      {/* 图表主体 */}
      <div className="flex items-end justify-between h-32 gap-2 w-full px-2">
        {chartData.map((item, index) => {
          // 计算高度百分比，最高 100%
          const heightPercent = Math.min(100, (item.minutes / maxMinutes) * 100);
          const isToday = index === 6;

          return (
            <div key={item.date} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
               {/* Tooltip (鼠标悬停显示具体分钟) */}
               <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -mt-8 bg-gray-800 text-white text-[10px] px-2 py-1 rounded mb-1 pointer-events-none z-10">
                   {item.minutes}min
               </div>

               {/* 柱子 */}
               <div className="w-full bg-gray-100 rounded-t-lg rounded-b-[4px] relative h-full flex items-end overflow-hidden">
                  <div 
                    className={`w-full transition-all duration-1000 ease-out rounded-t-lg ${isToday ? 'opacity-100' : 'opacity-70'}`}
                    style={{ 
                        height: `${heightPercent}%`, 
                        backgroundColor: item.minutes > 0 ? themeColor : 'transparent',
                        minHeight: item.minutes > 0 ? '4px' : '0' 
                    }}
                  >
                    {/* 如果没有数据，显示一个小灰点占位 */}
                    {item.minutes === 0 && (
                        <div className="w-full h-1 bg-gray-200 absolute bottom-0"></div>
                    )}
                  </div>
               </div>

               {/* X轴标签 */}
               <span className={`text-[10px] font-bold ${isToday ? 'text-theme-600' : 'text-gray-300'}`}>
                   {item.label}
               </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MiniActivityChart;