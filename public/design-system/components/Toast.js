let timer = null;

export function showToast(message, durationMs = 2400) {
  let node = document.getElementById('ui-toast');
  if (!node) {
    node = document.createElement('div');
    node.id = 'ui-toast';
    node.className = 'ui-toast hidden';
    document.body.appendChild(node);
  }
  node.textContent = message;
  node.classList.remove('hidden');
  clearTimeout(timer);
  timer = setTimeout(() => node.classList.add('hidden'), durationMs);
}
