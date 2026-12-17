// Tệp 245 — sao lưu: chu (slcanh=1): gói ZIP đủ bảng + KE.json; lỗi một bảng / giữa trang / thiếu dòng → dừng, nêu bảng, không tải tệp, không ghi LOG; tải bản tự động; cảnh báo. ql / qlt: không thấy gì.
// Chạy: index.html?auto=1&confirm=1&slcanh=1&role=chu&script=flow_sl245 (và role=ql, role=qlt) — slcanh=1 bật dòng "Quá 26 giờ chưa có bản sao lưu" của giả lập.
import { rpc } from '../js/sb.js';
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s), role = new URLSearchParams(location.search).get('role');
  const step = async (name, fn) => { window.__ERR.length = 0; let r = ''; const e0 = []; try { r = await fn((dk, t) => { if (!dk) e0.push('HỎNG: ' + t); }); } catch (e) { e0.push('flow: ' + e.stack); } out.push({ route: name, title: String(r || 'ok').slice(0, 600), len: 0, errs: [...e0, ...window.__ERR] }); };
  const di = async (h, s) => { location.hash = '#/trong'; await sleep(200); location.hash = h; for (let i = 0; i < 150 && !$(s); i++) await sleep(100); await sleep(400); };
  const tran = () => document.documentElement.scrollWidth <= innerWidth + 1;
  await step('Việc hôm nay', async (ok) => {
    await di('#/hom-nay', 'h1'); for (let i = 0; i < 60 && !/Quá 26 giờ/.test(document.body.innerText) && role === 'chu'; i++) await sleep(100); await sleep(1200);
    const co = /Quá 26 giờ chưa có bản sao lưu/.test(document.body.innerText);
    ok(!!$('#hn-sao-luu') === (role === 'chu') && (document.body.innerText.match(/Quá 26 giờ chưa có/g) || []).length === (role === 'chu' ? 1 : 0), 'phải đúng một dòng đầu trang với Chủ');
    ok(co === (role === 'chu'), `dòng sao lưu hỏng: ${co} với vai ${role}`); ok(tran(), 'tràn ngang'); return 'thấy=' + co;
  });
  if (role !== 'chu') {
    await step('Dữ liệu & sao lưu bị chặn', async (ok) => { await di('#/quan-ly/du-lieu', 'h1'); ok(!$('#export-btn') && !$('#sl-hong'), 'vai khác vào được trang'); let e = ''; try { await rpc('app_backup_goi_tao', {}); } catch (x) { e = x.message; } ok(/Chỉ Chủ/.test(e), 'gọi thẳng được'); return e; });
    return;
  }
  await di('#/quan-ly/du-lieu', '#export-btn');
  await step('Trang Dữ liệu & sao lưu', async (ok) => { ok(/Quá 26 giờ/.test($('#sl-hong')?.innerText || ''), 'không có khung cảnh báo'); ok(tran(), 'tràn ngang'); return $('#sl-hong')?.innerText; });
  let blob = null; const goc = URL.createObjectURL; URL.createObjectURL = (b) => { blob = b; return goc.call(URL, b); };
  const bam = async (nut, o) => { blob = null; nut.click(); await sleep(50); for (let i = 0; i < 900 && nut.disabled; i++) await sleep(100); return $(o).textContent; };
  const nLog = () => (window.__LOGZIP_N || 0);
  const T0 = (await rpc('app_backup_goi_tao', {})).bang, nhieu = Object.keys(T0).sort((a, b) => T0[b].dong - T0[a].dong)[0];
  for (const t of ['weekly_schedule_entries', 'employees', nhieu]) {
    await step('Lỗi đọc bảng ' + t, async (ok) => { window.__SLHONG = t; const s = await bam($('#export-btn'), '#export-status'); window.__SLHONG = null;
      ok(!blob, 'vẫn tải tệp'); ok(s.includes(`"${t}"`) && /KHÔNG tạo được/.test(s) && /Mất kết nối/.test(s), 'không báo rõ bảng'); ok(!nLog(), 'vẫn ghi đã sao lưu'); return s; });
  }
  await step('Trang thiếu một dòng', async (ok) => { window.__SLSAI = 'employees'; const s = await bam($('#export-btn'), '#export-status'); window.__SLSAI = null; ok(!blob && /"employees" tải về không khớp/.test(s) && !nLog(), 'không phát hiện thiếu dòng'); return s; });
  const xem = async (ok) => {
    const z = await window.JSZip.loadAsync(blob), ke = JSON.parse(await z.file('KE.json').async('string')); const { md5 } = await import('../js/md5.js'); let sai = [];
    for (const t of Object.keys(T0)) { const f = z.file(`du_lieu/${t}.jsonl`), s = f ? await f.async('string') : null; if (s == null || md5(s) !== ke.bang[t].md5 || (s ? s.split('\n').length : 0) !== ke.bang[t].dong) sai.push(t); }
    ok(!sai.length, 'bảng sai: ' + sai); ok(ke.goi === undefined && ke.tong > 0, 'tệp kê'); return z;
  };
  await step('Gói đủ', async (ok) => {
    const s = await bam($('#export-btn'), '#export-status'); ok(blob, s); if (!blob) return s; const z = await xem(ok);
    ok(nLog() === 1, 'phải ghi LOG một lần, đang ' + nLog()); ok(z.file('xep_lich.sqlite3') && z.file('manifest.json') && z.file('du_lieu_tinh_nang_moi.json'), 'thiếu tệp cũ');
    const SQL = await window.initSqlJs(), db = new SQL.Database(await z.file('xep_lich.sqlite3').async('uint8array'));
    const c = db.exec('PRAGMA table_info(employees)')[0].values.map((r) => r[1]); ok(['pay_cash', 'is_outsider', 'outsider_hidden', 'stopped_at'].every((k) => c.includes(k)), 'thiếu cột nhân viên');
    ok(db.exec('select count(*) from weekly_schedule_entries')[0].values[0][0] === T0.weekly_schedule_entries.dong, 'bản SQLite thiếu dòng lịch');
    ok(!/password_hash":"[^"]/.test(await z.file('du_lieu_tinh_nang_moi.json').async('string')), 'có mật khẩu'); return s;
  });
  await step('Tải bản tự động', async (ok) => { const s = await bam($('.ab-get'), '#ab-status'); ok(blob && /Đã tạo gói ZIP/.test(s), s); if (blob) await xem(ok); ok(nLog() === 1, 'tải bản tự động không tính là đã tải gói'); ok(tran(), 'tràn ngang'); return s; });
  URL.createObjectURL = goc;
  await step('LOG', async (ok) => { const { actLabel } = await import('../js/log_nhan.js'); ok(actLabel('sao_luu_hong') === 'Sao lưu tự động hỏng', 'chữ LOG'); await di('#/quan-ly/log', 'h1'); ok(tran(), 'tràn ngang'); });
};
