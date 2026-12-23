export const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export function titleBlock(title, intro, meta = '') {
  return `<header class="page-heading">${meta ? `<p class="eyebrow">${esc(meta)}</p>` : ''}<h1>${esc(title)}</h1><p class="intro">${esc(intro)}</p></header>`;
}
export function options(items, selected, tr) {
  return items.map(item => `<option value="${esc(item.value)}" ${String(item.value) === String(selected) ? 'selected' : ''}>${esc(tr(item.label))}</option>`).join('');
}
export function saveButton(c, id, label = 'save') {
  return `<button class="button ink" data-save ${c.store.has(id) ? 'disabled' : ''}>${c.t(c.store.has(id) ? 'saved' : label)}</button>`;
}
export function pair(zh, en) { return { zh, en }; }
export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function copy(text, c) {
  try {
    await navigator.clipboard.writeText(text);
    c.toast(c.t('copied'));
  } catch {
    c.toast(c.t('copyFailed'));
    const dialog = document.createElement('dialog');
    dialog.className = 'copy-dialog';
    dialog.innerHTML = `<form method="dialog"><button class="text-button" aria-label="${c.lang === 'zh' ? '关闭' : 'Close'}">×</button></form><textarea aria-label="${c.lang === 'zh' ? '手动复制文本' : 'Text to copy'}">${esc(text)}</textarea>`;
    document.body.append(dialog); dialog.showModal();
    dialog.querySelector('textarea').select();
    dialog.addEventListener('close', () => dialog.remove());
  }
}
export function bindSave(root, c, entry) {
  const button = root.querySelector('[data-save]');
  const roundKey = c.roundKey;
  button.onclick = () => {
    const snapshot = typeof entry === 'function' ? entry() : entry;
    return c.write(() => {
      c.store.save(snapshot, roundKey);
      if (button.isConnected) {
        button.disabled = true;
        button.textContent = c.t('saved');
      } else c.render();
      c.toast(c.t('saved'));
    });
  };
}
