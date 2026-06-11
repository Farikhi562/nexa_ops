export function createId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function addAudit(data, actor, module, action, detail = '') {
  const log = {
    id: createId('log'),
    at: nowIso(),
    actor: actor?.name || actor?.username || actor?.email || 'Unknown',
    module,
    action,
    detail
  };
  return {
    ...data,
    auditLogs: [log, ...(data.auditLogs || [])].slice(0, 250)
  };
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try { resolve(JSON.parse(reader.result)); } catch (error) { reject(error); }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export function copyToClipboard(text) {
  if (navigator?.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const textarea = document.createElement('textarea');
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  return Promise.resolve();
}
