// Bài thử 01/12 (tệp 244): dòng bàn giao đã vào Công việc mà nhân viên sửa / xoá ở phiếu → báo rõ, màn hình trả lại dòng đang có. role=nv, máy tính + điện thoại.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)]; const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const wait = async (f, n = 120) => { for (let i = 0; i < n; i++) { if (typeof f === 'string' ? $(f) : f()) return true; await sleep(100); } return false; };
  const bao = []; window.alert = (m) => { bao.push(m); };
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA: T } = await import('../test/data.js'); const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const ov = await rpc('app_ca_overview', { p_date: day }); const id = await rpc('app_ca_open', { p_branch: ov[0].branch_id, p_date: day, p_shift: ov[0].shift }); const br = T.shift_reports.find((x) => x.id === id).branch_id;
    const h = Math.max(0, ...T.handover_items.map((x) => x.id)) + 1;
    ['Máy pha rò nước', 'Dòng xoá', 'Dòng thường'].forEach((c, i) => T.handover_items.push({ id: h + i, branch_id: br, report_id: id, content: c, created_by: 1, created_at: day + ' 08:00:00' }));
    const cur = T.shift_reports.find((x) => x.id === id), pid = Math.max(...T.shift_reports.map((x) => x.id)) + 1, yd = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
    T.shift_reports.push({ ...cur, id: pid, work_date: yd, status: 'hoan_thanh' });   // ca trước còn việc → có nút "Xem việc" nhảy thẳng tới bước Bàn giao
    T.handover_items.push({ id: h + 9, branch_id: br, report_id: pid, content: 'Việc ca trước', created_by: 1, created_at: yd + ' 07:00:00' });
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/ca/phieu?id=' + id; await wait('.cm-col'); await sleep(800); $('#cm-claim')?.click(); await wait('.cm-person, #cm-helper'); await sleep(800);
    const toi = async () => { $('.cm-ho-nhac [data-shift-step]')?.click(); await wait('#cm-add-ho', 60); await sleep(400); };
    await toi(); ok($$('[data-ho]').length === 3, `bước Bàn giao hiện 3 dòng (${$$('[data-ho]').length})`);
    T.handover_items.filter((x) => [h, h + 1].includes(x.id)).forEach((x) => { x.task_id = 88000 + x.id; });   // trong lúc đang mở phiếu, hai dòng đã thành việc
    const t = $$('[data-ho]').find((x) => x.value === 'Máy pha rò nước'); t.value = 'Đổi chữ'; t.dispatchEvent(new Event('input', { bubbles: true }));
    $$('[data-hox]')[1].click(); await sleep(300); $('#cm-add-ho').click(); await sleep(200);
    const m = $$('[data-ho]').slice(-1)[0]; m.value = 'Dòng mới'; m.dispatchEvent(new Event('input', { bubbles: true }));
    $('#cm-back').click(); await wait(() => bao.length, 60); await sleep(500);
    ok(bao.length === 1 && /Máy pha rò nước/.test(bao[0]) && /Dòng xoá/.test(bao[0]) && /đã vào Công việc/.test(bao[0]), `báo rõ hai dòng (${bao[0] || '-'})`);
    const L = () => T.handover_items.filter((x) => x.report_id === id).map((x) => x.content).sort().join('|');
    ok(L() === ['Máy pha rò nước', 'Dòng xoá', 'Dòng thường', 'Dòng mới'].sort().join('|'), `máy chủ giữ hai dòng, dòng thường và dòng mới đúng (${L()})`);
    await toi(); ok($$('[data-ho]').map((x) => x.value).sort().join('|') === L(), 'màn hình trả lại đúng các dòng');
    ok(bao.length === 1 && L().split('|').length === 4, 'lưu lại: không báo lặp, không nhân đôi');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, 'không tràn ngang');
  } catch (e) { r.push('LỖI flow ' + e.message); }
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 'bg244', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong });
};
