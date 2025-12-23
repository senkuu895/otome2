import React, { useState, useEffect } from 'react';
import { Lock, Key, Loader2, AlertCircle } from 'lucide-react';

// 记得确认这里的地址是你自己的 Cloudflare Worker 地址
const WORKER_URL = "https://otome.lin-117.workers.dev"; 

interface AuthGuardProps {
  children: React.ReactNode;
}

const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [inputCode, setInputCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('otome_vip_token');
    if (token === 'valid_vip_user') {
      setIsAuthorized(true);
    }
    setIsLoading(false);
  }, []);

  const handleVerify = async () => {
    if (!inputCode.trim()) return;
    setVerifying(true);
    setErrorMsg('');

    try {
      const res = await fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: inputCode.trim() })
      });
      
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('otome_vip_token', 'valid_vip_user');
        alert("激活成功！Welcome back.");
        setIsAuthorized(true);
      } else {
        setErrorMsg(data.message || "验证失败");
      }
    } catch (e) {
      setErrorMsg("网络连接失败，请检查网络");
    } finally {
      setVerifying(false);
    }
  };

  if (isLoading) return null;

  if (isAuthorized) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-6 font-sans">
      <div className="bg-white/90 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-2xl w-full max-w-md border border-white/60 relative overflow-hidden">
        
        {/* 背景装饰微调，更有质感 */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-100 rounded-full blur-3xl opacity-40"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-100 rounded-full blur-3xl opacity-40"></div>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-gradient-to-tr from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center text-white shadow-lg mb-6 shadow-purple-200">
            <Lock size={28} strokeWidth={2.5} />
          </div>
          
          <h1 className="text-2xl font-bold text-gray-800 mb-2 tracking-tight">focusmate</h1>
          <p className="text-xs text-gray-400 mb-8 leading-relaxed uppercase tracking-wider font-medium">
            Premium Lifetime Access
          </p>

          <div className="w-full space-y-4">
            <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors">
                    <Key size={18} />
                </div>
                <input 
                  type="text" 
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="输入激活码"
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-4 pl-11 pr-4 focus:outline-none focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-purple-50 transition-all text-sm font-bold text-gray-700 tracking-wide placeholder:font-normal"
                />
            </div>

            {errorMsg && (
                <div className="flex items-center gap-2 text-xs text-red-500 bg-red-50 p-3 rounded-xl animate-in fade-in slide-in-from-top-1">
                    <AlertCircle size={14} />
                    <span>{errorMsg}</span>
                </div>
            )}

            <button 
              onClick={handleVerify}
              disabled={verifying}
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-purple-200 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed hover:shadow-2xl hover:-translate-y-0.5"
            >
              {verifying ? <Loader2 className="animate-spin" size={20} /> : '现在解锁'}
            </button>
            
            {/* 这里的“获取激活码”链接已经被删除了 */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthGuard;