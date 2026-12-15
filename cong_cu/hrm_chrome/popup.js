const gui = (m) => new Promise((ok) => chrome.runtime.sendMessage(m, (r) => ok(r?.state || {})));
const gio = (t) => t ? new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '';
function ve(s) {
  const r = s.run || {};
  const tt = document.getElementById('tt');
  tt.textContent = r.status === 'running' ? r.message : r.message || 'Chưa chạy lần nào.';
  tt.className = r.status === 'error' ? 'loi' : '';
  document.getElementById('cuoi').textContent = r.finished ? `Lần chạy gần nhất: ${gio(r.finished)}` : '';
  document.getElementById('chay').disabled = r.status === 'running';
  document.getElementById('bat').checked = s.enabled !== false;
}
document.getElementById('chay').onclick = async () => ve(await gui({ type: 'run' }));
document.getElementById('bat').onchange = async (e) => ve(await gui({ type: 'enable', value: e.target.checked }));
ve(await gui({ type: 'state' }));
setInterval(async () => ve(await gui({ type: 'state' })), 2000);
