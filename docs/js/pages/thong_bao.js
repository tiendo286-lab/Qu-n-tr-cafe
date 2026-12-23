import { state } from '../app.js?v=2026.12.23.17';
import { when } from '../data.js?v=2026.12.23.17';
import { rpc, sel } from '../sb.js?v=2026.12.23.17';
import { $, html, str } from '../ui.js?v=2026.12.23.17';

export const perm = null;   // UI-01: ai đăng nhập cũng xem thông báo của mình (máy chủ đã lọc theo account_id)
const KIND = [
  ['thay đổi', '!', '#ffedd5', '#9a3412'],
  ['Sắp hết hạn', '!', '#fee2e2', '#991b1b'],
  ['Đã mở order', '+', 'var(--info-bg)', 'var(--info-ink)'],
  ['đã được chốt', '✓', 'var(--ok-bg)', 'var(--ok-ink)'],
  ['giành quyền', '!', '#ffedd5', '#9a3412'],
  ['Việc mới', '+', 'var(--info-bg)', 'var(--info-ink)'],
  ['Nội quy', '§', 'var(--plum-bg)', 'var(--plum-ink)'],
  ['hỗ trợ', '?', 'var(--info-bg)', 'var(--info-ink)'],
  ['Quy trình', '§', 'var(--plum-bg)', 'var(--plum-ink)'],
  ['chờ duyệt', '!', '#ffedd5', '#9a3412'],
  ['duyệt hoàn thành', '✓', 'var(--ok-bg)', 'var(--ok-ink)'],
  ['làm lại', '!', '#fee2e2', '#991b1b'],
];

const PAGE = 100;   // mỗi lần tải 100 tin
// Link trong tin: luôn về dạng "/duong-dan?tham-so". Tin cũ + vài hàm máy chủ ghi thừa dấu # ở đầu ("#/ca/…") hoặc có "#…" ở cuối → trước đây nút Xem ra "Đường dẫn không đúng".
export const linkOf = (l) => { const s = String(l || '').replace(/^#+/, '').split('#')[0]; return s.startsWith('/') ? s : ''; };

const card = (r) => {
  const k = KIND.find(([key]) => r.title.includes(key)) || [null, '•', 'var(--line-soft)', 'var(--ink-2)'];
  const link = linkOf(r.link);
  return html`<article class="card ntf">
    <div class="ico" style="background:${k[2]};color:${k[3]}" aria-hidden="true">${k[1]}</div>
    <div class="ntf-body">
      <div class="n-head"><div class="ttl">${r.title}</div>${r.read_at ? '' : html`<span class="dot-unread" aria-label="Chưa đọc"></span>`}</div>
      ${(r.body || '').split('\n').filter(Boolean).map((l) => html`<div class="n-line">${l}</div>`)}
      <div class="when">${when(r.created_at)}${link ? html` · <a href="#${link}">Xem</a>` : ''}</div>
    </div></article>`;
};
// tải 100 tin (mới trước); before = chỉ lấy tin cũ hơn id này. Hỏi dư 1 tin để biết còn tin cũ hơn không.
async function load(me, before) {
  const rows = await sel('notifications', '*', (b) => { let q = b.eq('account_id', me.account_id); if (before) q = q.lt('id', before); return q.order('id', { ascending: false }).limit(PAGE + 1); });
  return { rows: rows.slice(0, PAGE), more: rows.length > PAGE };
}
// 23/12/2026: CHỈ đánh dấu đã đọc những tin vừa hiện (khoảng id của lượt vừa tải) — trước đây mở trang là đánh dấu hết, kể cả tin cũ hơn chưa hề hiện.
// Trả về số tin còn chưa đọc; null = không đánh dấu (không có tin mới, đang Xem như người khác, hoặc máy chủ lỗi → giữ nguyên số chuông).
async function markRead(rows) {
  if (state.me?.view_as || !rows.some((r) => !r.read_at)) return null;
  try { return Number(await rpc('app_notifications_read_range', { p_from: rows[rows.length - 1].id, p_to: rows[0].id })) || 0; } catch (_) { return null; }
}
// số trên chuông đầu trang (trang đã vẽ xong thì sửa tại chỗ)
function bell(n) {
  document.querySelectorAll('.sb-bell').forEach((a) => {
    let b = a.querySelector('.bell-n');
    if (n > 0) { if (!b) { b = document.createElement('span'); b.className = 'bell-n'; a.appendChild(b); } b.textContent = n; } else if (b) b.remove();
  });
}
const moreBtn = (left) => html`<button type="button" class="btn secondary" id="tb-them">Xem tin cũ hơn${left > 0 ? ` (còn ${left} chưa đọc)` : ''}</button>`;

export async function render({ me }) {
  let { rows, more } = await load(me, null);
  const shown = rows.filter((r) => !r.read_at).length;
  const left0 = await markRead(rows);
  if (left0 != null) state.unread = left0;
  let left = left0 != null ? left0 : Math.max(0, (state.unread || 0) - shown);   // tin chưa đọc chưa hiện
  const nUnread = shown + left;
  let last = rows.length ? rows[rows.length - 1].id : null;
  const body = html`${rows.length ? '' : html`<div class="card">Chưa có thông báo nào.</div>`}<div class="stack" id="tb-list" style="gap:12px">${rows.map(card)}</div>
    <div id="tb-more" style="text-align:center">${more ? moreBtn(left) : ''}</div>
    <div class="det" style="text-align:center;padding-top:4px">Thông báo tự xóa sau 60 ngày.</div>`;
  return {
    title: 'Thông báo',
    html: html`<div class="page-head"><div><h1>Thông báo</h1><div class="sub">${nUnread ? `${nUnread} chưa đọc · ` : ''}Thông báo cũ hơn 60 ngày tự xóa.</div></div></div><div class="stack" style="max-width:640px;gap:12px">${body}</div>`,
    mount(root) {
      const box = $('#tb-more', root);
      if (!box) return;
      box.addEventListener('click', async (e) => {
        const b = e.target.closest('#tb-them'); if (!b || b.disabled) return;
        b.disabled = true; b.textContent = 'Đang tải…';
        try {
          const next = await load(me, last);
          if (next.rows.length) {
            $('#tb-list', root).insertAdjacentHTML('beforeend', str(html`${next.rows.map(card)}`));
            last = next.rows[next.rows.length - 1].id;
            const n = await markRead(next.rows);
            if (n != null) { state.unread = n; left = n; bell(n); }
          }
          box.innerHTML = next.more ? str(moreBtn(left)) : '';
        } catch (err) { b.disabled = false; b.textContent = 'Chưa tải được — bấm để thử lại'; }
      });
    },
  };
}
