(() => {
  const screen = document.getElementById('lumina-screen');
  if (!screen) return;
  const controls = [...document.querySelectorAll('[data-lumina-screen]')];
  const title = document.querySelector('[data-lumina-title]');
  const description = document.querySelector('[data-lumina-description]');
  const features = {
    guide: {
      title: '心理知識與練習引導',
      description: '依情緒、睡眠及日常狀態整理引導內容，使用原生導覽查看不同的自我照顧主題。'
    },
    toolbox: {
      title: '自我練習工具箱',
      description: '整合呼吸練習、Grounding、肌肉放鬆、身體掃描、情緒日誌、認知重構及界線練習等功能。'
    },
    lumina: {
      title: '情緒樹洞',
      description: '以自然語言情緒分析讀取使用者的文字，搭配依情緒分數選擇的回應，並在裝置上保存紀錄。'
    },
    track: {
      title: '個人紀錄與歷程追蹤',
      description: '以 Swift Charts 呈現情緒及練習紀錄，支援歷史檢視和 PDF 匯出。畫面使用 App 內建示例資料。'
    },
    me: {
      title: '個人設定與資料管理',
      description: '集中管理核心價值、個人界線、安全計畫與紀錄相關設定；展示頁使用 App 內建示例帳號。'
    }
  };
  let selected = 'lumina';
  let request = 0;
  const loaded = new Map();
  const asset = new URL('../../assets/img/projects/lumina/', location.href);
  function imageURL(feature, mode) {
    return new URL(`${feature}-${mode}.jpg`, asset).href;
  }
  function load(url) {
    if (!loaded.has(url)) {
      loaded.set(url, new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(url);
        image.onerror = () => { loaded.delete(url); reject(new Error('Screenshot could not load')); };
        image.src = url;
      }));
    }
    return loaded.get(url);
  }
  async function render() {
    const id = ++request;
    const appearance = document.documentElement.dataset.mode === 'night' ? 'dark' : 'light';
    const info = features[selected];
    for (const button of controls) {
      button.setAttribute('aria-pressed', String(button.dataset.luminaScreen === selected));
    }
    title.textContent = info.title;
    description.textContent = info.description;
    try {
      const url = await load(imageURL(selected, appearance));
      if (id !== request) return;
      screen.src = url;
      screen.alt = `Lumina App ${appearance === 'dark' ? '深色' : '淺色'}模式的${info.title}畫面`;
    } catch {
      if (id === request) description.textContent = '畫面暫時無法載入，請重新選擇功能。';
    }
  }
  for (const button of controls) {
    button.addEventListener('click', () => {
      selected = button.dataset.luminaScreen;
      render();
    });
    function preload() {
      const appearance = document.documentElement.dataset.mode === 'night' ? 'dark' : 'light';
      load(imageURL(button.dataset.luminaScreen, appearance)).catch(() => {});
    }
    button.addEventListener('pointerenter', preload, {passive: true});
    button.addEventListener('focus', preload);
  }
  new MutationObserver(render).observe(document.documentElement, {attributes: true, attributeFilter: ['data-mode']});
  render();
})();
