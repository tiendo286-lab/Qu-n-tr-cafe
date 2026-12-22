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
  const m = s.runMay || {}, tm = document.getElementById('ttMay');
  tm.textContent = m.message || 'Chưa chạy lần nào.';
  tm.className = m.status === 'error' ? 'loi' : '';
  document.getElementById('cuoiMay').textContent = m.finished ? `Lần gần nhất: ${gio(m.finished)}` : '';
  document.getElementById('chayMay').disabled = m.status === 'running' || r.status === 'running';
  document.getElementById('batMay').checked = s.may !== false;
  document.getElementById('buCa').checked = s.buCa === true;
}
document.getElementById('chay').onclick = async () => ve(await gui({ type: 'run' }));
document.getElementById('bat').onchange = async (e) => ve(await gui({ type: 'enable', value: e.target.checked }));
document.getElementById('chayMay').onclick = async () => ve(await gui({ type: 'runMay' }));
document.getElementById('batMay').onchange = async (e) => ve(await gui({ type: 'may', value: e.target.checked }));
document.getElementById('buCa').onchange = async (e) => ve(await gui({ type: 'buCa', value: e.target.checked }));
const don = (await chrome.storage.local.get('donFile')).donFile;
if (don?.tong) document.getElementById('don').textContent += ` Đã dọn ${don.tong} file (lần gần nhất ${gio(don.luc)}).`;
ve(await gui({ type: 'state' }));
setInterval(async () => ve(await gui({ type: 'state' })), 2000);
