let timer = null;

export function showToast(message, durationMs = 2400) {
  let node = document.getElementById('tds-toast');
  if (!node) {
    node = document.createElement('div');
    node.id = 'tds-toast';
    node.className = 'tds-toast hidden';
    document.body.appendChild(node);
  }
  node.textContent = message;
  node.classList.remove('hidden');
  clearTimeout(timer);
  timer = setTimeout(() => node.classList.add('hidden'), durationMs);
}
