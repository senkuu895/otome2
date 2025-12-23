const DB_NAME = 'OtomeAudioDB';
const STORE_NAME = 'audios';
const DB_VERSION = 2; // 升级版本号，为了兼容新的数组结构

export type AudioType = 'tap' | 'start' | 'finish';

// 初始化数据库
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      // 如果存储库不存在，创建它
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// 保存音频 (追加模式：支持存多个)
export const addAudio = async (type: AudioType, file: Blob): Promise<void> => {
  const db = await openDB();
  // 强制设置文件类型，防止部分浏览器读不出 mime type
  const fixedFile = new Blob([file], { type: file.type || 'audio/mpeg' });

  return new Promise(async (resolve, reject) => {
    try {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      // 先读取现有的
      const getReq = store.get(type);
      
      getReq.onsuccess = () => {
        let existingData = getReq.result;
        let newData: Blob[] = [];

        if (Array.isArray(existingData)) {
           newData = [...existingData, fixedFile];
        } else if (existingData) {
           // 兼容旧版本：如果原本存的是单个 Blob，转为数组
           newData = [existingData, fixedFile];
        } else {
           newData = [fixedFile];
        }

        // 保存回数据库
        const putReq = store.put(newData, type);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      };
      
      getReq.onerror = () => reject(getReq.error);
    } catch (e) {
      reject(e);
    }
  });
};

// 获取该类型下音频的数量
export const getAudioCount = async (type: AudioType): Promise<number> => {
    const db = await openDB();
    return new Promise((resolve) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(type);
        request.onsuccess = () => {
            const res = request.result;
            if (Array.isArray(res)) resolve(res.length);
            else if (res) resolve(1);
            else resolve(0);
        };
        request.onerror = () => resolve(0);
    });
};

// 随机获取一个音频 (用于播放)
export const getRandomAudio = async (type: AudioType): Promise<Blob | null> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(type);

    request.onsuccess = () => {
        const res = request.result;
        if (!res) {
            resolve(null);
            return;
        }
        
        // 如果是数组（多文件），随机取一个
        if (Array.isArray(res) && res.length > 0) {
            const randomIndex = Math.floor(Math.random() * res.length);
            resolve(res[randomIndex]);
        } 
        // 如果是旧数据的单个对象，直接返回
        else if (res instanceof Blob) {
            resolve(res);
        } else {
            resolve(null);
        }
    };
    request.onerror = () => reject(request.error);
  });
};

// 清空某类型的音频
export const clearAudios = async (type: AudioType): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(type);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};