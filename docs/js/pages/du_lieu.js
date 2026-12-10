// Dữ liệu & sao lưu (chỉ Chủ): số liệu hiện có + tải gói sao lưu ZIP.
// (Phần nhập dữ liệu từ bản offline đã bỏ theo yêu cầu chủ hệ thống — ngày 07/11/2026.)
import { rpc, sb } from '../sb.js?v=2026.12.10.20';
import { md5 } from '../md5.js?v=2026.12.10.20';
import { SQLITE_SCHEMA } from '../sqlite_schema.js?v=2026.12.10.20';
import { $, html, loadScript } from '../ui.js?v=2026.12.10.20';

export const perm = 'du_lieu';

const SQLJS = 'lib/sql.js-1.10.3/';
const JSZIP = 'lib/jszip-3.10.1/jszip.min.js';
const LABELS = {
  employees: 'Nhân viên', weeks: 'Tuần làm việc', order_entries: 'Ô order', weekly_schedule_entries: 'Ô lịch tuần',
  branches: 'Cơ sở', shifts: 'Ca làm việc', fixed_schedule_entries: 'Ô lịch cố định', staffing_requirements: 'Ô định biên',
};
// Bảng của các tính năng mới (web không đọc thẳng được — đếm qua hàm app_backup_counts)
const EXTRA_LABELS = { shift_reports: 'Phiếu chốt ca', tasks: 'Công việc', docs: 'Nội quy & quy trình', trainings: 'Phiếu đào tạo', support_requests: 'Yêu cầu hỗ trợ' };

async function count(table) {
  const { count: n, error } = await sb.from(table).select('*', { count: 'exact', head: true });
  return error ? null : n ?? 0;
}

export async function render() {
  const keys = Object.keys(LABELS);
  const [nums, extra, AB] = await Promise.all([Promise.all(keys.map((k) => count(k).catch(() => null))), rpc('app_backup_counts').catch(() => ({})), rpc('app_auto_backups').catch(() => null)]);
  const TT = AB?.trang_thai;
  return {
    title: 'Dữ liệu & sao lưu',
    html: html`
      <div class="page-head"><div><h1>Dữ liệu &amp; sao lưu</h1>
        <div class="sub">Chỉ Chủ vào được. Xem số liệu hiện có và tải bản sao lưu về máy.</div></div></div>
      ${TT?.hong ? html`<section class="card stack" id="sl-hong" style="border:2px solid #b91c1c;background:#fef2f2;margin-bottom:12px"><strong style="color:#991b1b">${TT.ly_do}</strong>
        <div style="font-size:14px">Anh bấm Tải gói dữ liệu ZIP ngay bây giờ, rồi báo người làm web.${TT.chi_tiet ? html` Máy chủ ghi: ${TT.chi_tiet}` : ''}</div></section>` : ''}
      <div class="grid2">
        <section class="card stack">
          <h2 style="margin:0">Dữ liệu hiện tại trên web</h2>
          <div class="kv">${keys.filter((k, i) => nums[i] !== null).map((k) => html`<div>${LABELS[k]}</div><strong>${nums[keys.indexOf(k)]}</strong>`)}
            ${Object.entries(EXTRA_LABELS).filter(([k]) => extra[k] != null).map(([k, l]) => html`<div>${l}</div><strong>${extra[k]}</strong>`)}</div>
        </section>
        <section class="card stack">
          <h2 style="margin:0">Tải bản sao lưu</h2>
          <div style="font-size:14px;color:var(--ink-2);line-height:1.6">Tải về máy một gói ZIP gồm <strong>toàn bộ dữ liệu</strong>: lịch tuần, order, nhân viên, chi nhánh, ca, định biên, lịch cố định, phiếu chốt ca, công việc, nội quy &amp; quy trình, cam kết, đào tạo, yêu cầu hỗ trợ.
            Mật khẩu và ảnh (ảnh phiếu ca, ảnh trong tài liệu) không nằm trong gói.
            Nên tải hằng tuần và cất ở nơi an toàn (máy tính, Google Drive).</div>
          <div><button class="btn" type="button" id="export-btn">Tải gói dữ liệu ZIP</button></div>
          <div id="export-status" style="font-size:13px;color:var(--muted)"></div>
          ${AB ? html`<div class="st-meta">Lần tải gói ZIP gần nhất: <strong>${AB.last_zip || 'chưa tải lần nào'}</strong>. Thứ Hai hằng tuần web nhắc nếu 7 ngày chưa tải.</div>` : ''}
        </section>
      </div>
      ${AB ? html`<section class="card stack" style="margin-top:12px">
        <h2 style="margin:0">Sao lưu tự động hằng ngày (trên máy chủ)</h2>
        <div style="font-size:14px;color:var(--ink-2);line-height:1.6">Máy chủ tự chụp <strong>toàn bộ dữ liệu lúc 02:30 sáng mỗi ngày</strong>, giữ 7 bản gần nhất — phòng khi lỡ xóa / sửa sai (lấy lại nhờ công cụ khôi phục, web không có nút). Hỏng hoặc quá 26 giờ chưa có bản mới thì web báo Chủ.
          Bản này nằm cùng máy chủ nên <strong>vẫn cần tải gói ZIP về máy</strong> hằng tuần. Bấm "Tải về" để lưu 1 bản (gói ZIP).</div>
        ${AB.list.length ? html`<div class="table-wrap"><table class="table"><thead><tr><th>Lúc chụp</th><th class="r">Số bảng</th><th class="r">Số dòng</th><th class="r">Dung lượng</th><th></th></tr></thead>
          <tbody>${AB.list.map((b) => html`<tr><td>${b.at}</td><td class="r">${b.tables}</td><td class="r">${b.rows}</td><td class="r">${b.kb} KB</td><td><button type="button" class="btn sm secondary ab-get" data-id="${b.id}">Tải về</button></td></tr>`)}</tbody></table></div><div id="ab-status" style="font-size:13px;color:var(--muted)" aria-live="polite"></div>`
          : html`<div class="st-meta">Chưa có bản nào — bản đầu tiên chụp lúc 02:30 sáng.</div>`}
      </section>` : ''}`,
    mount() {
      $('#export-btn').addEventListener('click', () => exportZip($('#export-btn'), $('#export-status')));
      document.querySelectorAll('.ab-get').forEach((b) => b.addEventListener('click', async () => {
        await exportZip(b, $('#ab-status'), Number(b.dataset.id));
      }));
    },
  };
}

// ---------------- Xuất gói ZIP (tệp 245): máy chủ chụp mọi bảng trong một lần, web tải từng trang rồi đối chiếu số dòng + md5 từng bảng.
// Sai hoặc thiếu bất kỳ bảng nào → dừng, không tải tệp, không ghi "đã sao lưu". Khôi phục: cong_cu/khoi_phuc + tai_lieu/KHOI_PHUC.md.
async function docGoi(ban, noi) {
  noi('Máy chủ đang chụp dữ liệu…');
  const ke = await rpc('app_backup_goi_tao', { p_ban: ban ?? null });
  const ten = Object.keys(ke.bang).sort(), dl = {};
  if (!ten.length) throw new Error('máy chủ trả gói trống.');
  for (const t of ten) {
    const k = ke.bang[t], tr = [];
    for (let i = 0; i < k.trang; i++) {
      noi(`Đang đọc ${t} (${ten.indexOf(t) + 1}/${ten.length} bảng${k.trang > 1 ? `, trang ${i + 1}/${k.trang}` : ''})…`);
      try { tr.push(await rpc('app_backup_goi_trang', { p_goi: ke.goi, p_bang: t, p_trang: i })); }
      catch (e) { throw new Error(`đọc bảng "${t}" bị lỗi ở trang ${i + 1}/${k.trang} — ${e.message}`); }
      if (typeof tr[i] !== 'string') throw new Error(`đọc bảng "${t}" bị lỗi ở trang ${i + 1}/${k.trang} — máy chủ không trả dữ liệu.`);
    }
    dl[t] = tr.join('\n');
    if ((dl[t] ? dl[t].split('\n').length : 0) !== k.dong || md5(dl[t]) !== k.md5) throw new Error(`bảng "${t}" tải về không khớp máy chủ (thiếu hoặc sai dòng).`);
  }
  return { ke, dl };
}

async function exportZip(btn, status, ban = null) {
  const noi = (t) => { status.textContent = t; };
  btn.disabled = true;
  try {
    noi('Đang tải thư viện…');
    await loadScript(SQLJS + 'sql-wasm.js'); await loadScript(JSZIP);
    const SQL = await window.initSqlJs({ locateFile: (f) => SQLJS + f });
    const { ke, dl } = await docGoi(ban, noi);
    noi('Đang đóng gói…');
    const dong = (t) => (dl[t] ? dl[t].split('\n') : []);
    // Tệp SQLite kiểu bản offline (chỉ để xem nhanh; khôi phục dùng du_lieu/*.jsonl)
    const db = new SQL.Database();
    SQLITE_SCHEMA.forEach((ddl) => db.run(ddl));
    const tables = SQLITE_SCHEMA.filter((d) => d.startsWith('CREATE TABLE')).map((d) => d.match(/CREATE TABLE (?:IF NOT EXISTS )?"?([a-z_]+)"?/i)[1]);
    const cols = (t) => db.exec(`PRAGMA table_info("${t}")`)[0].values.map((r) => r[1]);
    const contacts = new Map(dong('employee_contacts').map((l) => JSON.parse(l)).map((c) => [c.employee_id, c]));
    const stats = {};
    db.run('BEGIN');
    for (const t of tables) {
      let rows = dong(t).map((l) => JSON.parse(l));
      if (t === 'employees') rows = rows.map((e) => ({ ...e, email: contacts.get(e.id)?.email || null, phone: contacts.get(e.id)?.phone || null }));
      if (t === 'accounts') rows = rows.map((a) => ({ ...a, password_hash: null, session_version: 1 }));
      const c = cols(t).filter((k) => rows.length && k in rows[0]);
      stats[t] = rows.length;
      if (!c.length) continue;
      const stmt = db.prepare(`INSERT OR IGNORE INTO "${t}" (${c.map((k) => `"${k}"`).join(',')}) VALUES (${c.map(() => '?').join(',')})`);
      rows.forEach((r) => stmt.run(c.map((k) => { const v = r[k]; return v === undefined ? null : typeof v === 'boolean' ? Number(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v; })));
      stmt.free();
    }
    db.run('COMMIT');
    const bytes = db.export();
    const tong = Object.values(ke.bang).reduce((s, k) => s + k.dong, 0), luc = String(ke.luc).slice(0, 19).replace(' ', 'T');
    const nen = { ...ke, tong }; delete nen.goi;
    const moi = Object.keys(dl).filter((t) => !tables.includes(t)).sort();
    const manifest = { format: 'QuanTriLichLamCafe-Transfer-v1', created_at: luc, app_version: 'Bản web GitHub Pages + Supabase', database: 'xep_lich.sqlite3',
      stats: { employees: stats.employees || 0, weeks: stats.weeks || 0, evaluation_rounds: stats.evaluation_rounds || 0, evaluation_round_employees: stats.evaluation_round_employees || 0, evaluation_voucher_allocations: stats.evaluation_voucher_allocations || 0 },
      web_extra: { file: 'du_lieu_tinh_nang_moi.json', tables: Object.fromEntries(moi.map((t) => [t, ke.bang[t].dong])) } };
    const info = ['GÓI SAO LƯU WEB QUẢN LÝ', `Thời điểm chụp: ${luc.replace('T', ' ')}`, `${Object.keys(dl).length} bảng, ${tong} dòng`, '',
      'KE.json: số dòng + md5 từng bảng. Thư mục du_lieu: mỗi bảng một tệp (dùng để khôi phục).',
      'KHÔNG có trong gói: mật khẩu đăng nhập, ảnh, ' + ke.ngoai.join(', ') + '.', 'Cách khôi phục: tai_lieu/KHOI_PHUC.md trong kho mã.', '',
      ...Object.keys(dl).sort().map((t) => `  ${t}: ${ke.bang[t].dong} dòng  md5 ${ke.bang[t].md5}`)].join('\n');
    const zip = new window.JSZip();
    zip.file('KE.json', JSON.stringify(nen, null, 1));
    Object.keys(dl).sort().forEach((t) => zip.file(`du_lieu/${t}.jsonl`, dl[t]));
    zip.file('xep_lich.sqlite3', bytes); zip.file('du_lieu_tinh_nang_moi.json', '{' + moi.map((t) => `${JSON.stringify(t)}:[${dong(t).join(',')}]`).join(',') + '}');
    zip.file('manifest.json', JSON.stringify(manifest, null, 2)); zip.file('THONG_TIN_DU_LIEU.txt', info);
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    noi('Đang kiểm lại gói…');
    const lai = await window.JSZip.loadAsync(blob);
    for (const t of Object.keys(dl)) if (md5(await (lai.file(`du_lieu/${t}.jsonl`)?.async('string') ?? Promise.resolve('\u0000'))) !== ke.bang[t].md5) throw new Error(`đóng gói bảng "${t}" bị sai.`);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `DU_LIEU_QUAN_TRI_LICH_LAM_${luc.slice(0, 10).replace(/-/g, '')}_${luc.slice(11, 16).replace(':', '')}.zip`;
    document.body.appendChild(a); a.click(); a.remove();
    let ghi = '';
    if (ban == null) try { await rpc('app_log', { p_action: 'xuat_du_lieu_zip', p_detail: JSON.stringify({ bang: Object.keys(dl).length, dong: tong }) }); } catch (_) { ghi = ' (Chưa ghi được vào LOG nên web có thể còn nhắc tải.)'; }
    noi(`Đã tạo gói ZIP: ${Object.keys(dl).length} bảng, ${tong} dòng, đã đối chiếu từng bảng — ${stats.employees || 0} nhân viên, ${stats.weeks || 0} tuần, ${ke.bang.shift_reports?.dong || 0} phiếu chốt ca, ${ke.bang.tasks?.dong || 0} công việc, ${ke.bang.trainings?.dong || 0} phiếu đào tạo.${ghi}`);
  } catch (e) {
    noi(`KHÔNG tạo được gói ZIP: ${e.message} Chưa tải tệp nào về máy và chưa ghi là đã sao lưu. Bấm lại để thử; vẫn lỗi thì chụp màn hình báo người làm web.`);
  }
  btn.disabled = false;
}
