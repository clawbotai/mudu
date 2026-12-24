(function () {
  const copyBtn = document.getElementById('copy-btn');
  const dlBtn = document.getElementById('dl-btn');
  const rawEl = document.getElementById('taste-raw');
  const toast = document.getElementById('toast');
  let timer = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.classList.remove('show');
    }, 2200);
  }

  async function getMarkdown() {
    try {
      const res = await fetch('./TASTE.md', { cache: 'no-cache' });
      if (res.ok) return await res.text();
    } catch (_) {}
    return rawEl ? rawEl.textContent : '';
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async function () {
      try {
        const md = await getMarkdown();
        await copyText(md);
        showToast('已复制全文，可直接贴给 AI 使用');
      } catch (_) {
        showToast('复制失败，可点击下方下载 TASTE.md');
      }
    });
  }

  if (dlBtn) {
    dlBtn.addEventListener('click', async function () {
      const md = await getMarkdown();
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TASTE.md';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('已开始下载 TASTE.md');
    });
  }
})();
