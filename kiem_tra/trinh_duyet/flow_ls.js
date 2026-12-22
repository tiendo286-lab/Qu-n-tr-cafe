// Tệp 209: khung "Lịch sử phiếu" ở trang phiếu giao (Đối soát hàng). role=chu / ql (confirm=1): có khung, có dòng số cũ → số mới;
// role=nv: không có khung, gọi thẳng hàm bị chặn. index.html + test/phone.html. Không dùng dữ liệu thật.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const boss = !!me.perms.doi_soat; const hadKt = !!me.perms.ke_toan; me.perms.ke_toan = true;
    await (async () => { if (me.role !== 'ql' || !me.employee_id) return; const { DATA: E } = await import('../test/data.js'); E.employee_branches ||= [];   // tệp 330: quản lý chỉ làm ở quán được giao — bài dựng phiếu ở LHP nên gán quản lý thử cho LHP
      if (!E.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) E.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); })();
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXLS', ship_at: day + ' 08:15', total: 0, lines: [{ code: 'L1', name: 'Cam thử', unit: 'Kg', qty: 5, price: 0, amount: 0 }, { code: 'L2', name: 'Sữa thử', unit: 'Hộp', qty: 2, price: 0, amount: 0 }] } });
    if (!hadKt) delete me.perms.ke_toan;
    const inv = async () => ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXLS');
    const d = await inv(); const [l1, l2] = d.lines.map((l) => l.id);
    await rpc('app_gh_deliv', { p_id: d.id, p_path: null, p_note: 'tài xế quên' });
    await rpc('app_gh_receive', { p_id: d.id, p_lines: [{ id: l1, qty: 4 }, { id: l2, qty: 2 }], p_note: 'Cam thử: phiếu 5, nhận 4 — rách' });
    await rpc('app_gh_receive', { p_id: d.id, p_lines: [{ id: l1, qty: 3 }, { id: l2, qty: 2 }], p_note: 'Cam thử: phiếu 5, nhận 3 — rách' });
    if (boss) await rpc('app_nh_check', { p_line: l1, p_qty: 4, p_note: 'đếm lại thấy 4' });
    location.hash = '#/hang-hoa/doi-soat?' + (boss ? 'ds' : 'xem') + '=' + d.id; await wait('#gh-ds .page-head'); await sleep(800);
    if (boss) {
      check(!!$('#gh-his'), 'Quản lý: trang phiếu có khung Lịch sử');
      $('#gh-his summary')?.click(); await wait('#gh-his .gh-his-r', 40); await sleep(300);
      const t = txt($('#gh-his'));
      check(/Gửi báo nhận hàng/.test(t), 'Có dòng "Gửi báo nhận hàng"');
      check(/Cam thử: phiếu 5, nhận 4 Kg/.test(t), 'Có dòng món lệch lúc nhận (phiếu 5, nhận 4)');
      check(/Sửa số Cam thử: 4 → 3 Kg/.test(t), 'Gửi lại đổi số: có dòng "Sửa số Cam thử: 4 → 3"');
      check(/Mở lại báo nhận và gửi lần nữa/.test(t), 'Có dòng gửi lại');
      check(/Quản lý thấy khác Cam thử: 3 → 4 Kg — đếm lại thấy 4/.test(t), 'Quản lý thấy khác (từ 18/12, tệp 318): có số nhân viên → số quản lý + ghi chú');
      check(/tài xế không mang hoá đơn giao/.test(t), 'Có dòng hoá đơn giao');
      check(document.querySelectorAll('#gh-his .gh-his-r small').length > 0 && [...document.querySelectorAll('#gh-his .gh-his-r small')].every((s) => txt(s)), 'Mỗi dòng có tên người làm');
      // làm thêm một thao tác rồi mở lại khung: thấy dòng mới
      await rpc('app_nh_uncheck', { p_line: l1 });
      $('#gh-his summary')?.click(); await sleep(200); $('#gh-his summary')?.click(); await sleep(800);
      check(/Bỏ dấu soát Cam thử/.test(txt($('#gh-his'))), 'Mở lại khung: thấy thao tác vừa làm (Bỏ dấu soát)');
    } else {
      check(!$('#gh-his'), 'Nhân viên: không có khung Lịch sử');
      let blocked = false; try { await rpc('app_gh_history', { p_id: d.id }); } catch (e) { blocked = /không có quyền/.test(e.message); }
      check(blocked, 'Nhân viên gọi thẳng hàm lịch sử: bị chặn');
    }
    check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Không tràn ngang');
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'ls', title: seen.join(' · '), errs: fails });
};
