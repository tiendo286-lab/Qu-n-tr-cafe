// Chặng 6.2 (anh Tiến duyệt hình mẫu 23/11): trang Duyệt nghỉ & làm thay (#/quan-ly/nghi-lam-thay).
// role=chu: dựng 3 phiếu đã gửi có nghỉ / hỗ trợ → thẻ Chờ phân loại: áp hàng loạt (tự ghép 1–1, x2), bỏ lý do 1 ca → Lưu: ca đó báo đỏ, ca khác lưu
//   → Chờ duyệt (tích sẵn) → Duyệt các ca đã tích → Đã duyệt → Sửa → Duyệt lại. role=qlt: như Chủ (tệp 220: Quản lý tổng duyệt ngang Chủ). role=ql: chỉ xem.
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)];
  const txt = (s) => ($(s)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 300) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const W = () => `rộng ${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`;
  const role = new URLSearchParams(location.search).get('role');
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  // 28/11 tối: bảng theo ca là mặc định → các bước thử dạng danh sách cũ mở bằng ?kieu=ds (go); bảng mở bằng goB
  const goB = async (h) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait('.x2p-tabs'); await sleep(800); };
  const go = (h) => goB(h + (h.includes('?') ? '&' : '?') + 'kieu=ds');
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2000);
    const { rpc } = await import('../js/sb.js');
    {
      var day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const ov = await rpc('app_ca_overview', { p_date: day });
      const emps = await rpc('app_ca_employees');
      // Phiếu đã gửi: absent=true → người đầu lịch nghỉ + 1 người hỗ trợ; absent=false → chỉ 1 người hỗ trợ làm thêm
      const mk = async (o, absent, more = 0, hid = null, aid = null) => {   // hid / aid: chỉ định người hỗ trợ / người nghỉ (cặp đổi ca)   // more: số người hỗ trợ thêm (ca nhiều người)
        const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: o.shift });
        for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_claim', { p_id: id, p_part: k, p_force: false });
        const R = await rpc('app_ca_get', { p_id: id });
        const staff = (R.staff || []).map((s, i) => ({ ...s, worked: !(absent && i === 0), absent_reason: absent && i === 0 ? 'Ốm' : null, time_in: '06:45', time_out: '12:39' }));
        if (absent && !staff.some((s) => s.source === 'lich' && !s.worked)) { const n = aid ? { id: aid } : emps.find((e) => !staff.some((s) => s.employee_id === e.id)); staff.push({ employee_id: n.id, source: 'lich', worked: false, absent_reason: 'Ốm' }); }
        const h = hid ? { id: hid } : emps.find((e) => !staff.some((s) => s.employee_id === e.id));
        staff.push({ employee_id: h.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' });
        for (let i = 0; i < more; i++) { const h2 = emps.find((e) => !staff.some((s) => s.employee_id === e.id)); staff.push({ employee_id: h2.id, source: 'ho_tro', worked: true, time_in: '06:45', time_out: '12:39' }); }
        await rpc('app_ca_save', { p_id: id, p: { rev_start: R.rev_start || day + ' 06:45', rev_end: (R.rev_start || '') > day + ' 12:00' ? day + ' 23:30' : day + ' 12:39', reported_transfer: 3000000, total_revenue: 5000000, pos_cash: 2000000, pos_transfer: 3000000,
          cash_counted: 3000000, ipos_opening: 1000000, pos_debt: 0, pos_diff: 0, cups: 50, moves: [], goods: [], handover: [], debts: [], staff } });
        await rpc('app_ca_photo_add', { p_id: id, p_path: 'r/x.jpg', p_kind: 'ipos' });
        for (const k of ['tien', 'nhan_su']) await rpc('app_ca_part_done', { p_id: id, p_part: k, p_on: true, p_as_staff: true });
        return id;
      };
      var mkCa = mk, ovAll = ov, empAll = emps, pickOv = []; for (const o of ov) if (!pickOv.some((x) => x.branch_id === o.branch_id)) pickOv.push(o);
    }
    const mo = async (h, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait(sel, 250); await sleep(700); };
    if (role === 'chu' || role === 'qlt') {
      // 30/11 (anh Tiến: "bỏ tab cũ"): trang cũ chỉ còn cho quản lý cơ sở xem; Chủ / Quản lý tổng tự sang Duyệt theo buổi
      const pick = pickOv; let ids = []; try { ids = [await mkCa(pick[0], true), await mkCa(pick[1], true), await mkCa(pick[2], false)]; } catch (e) { r.push(`(không dựng đủ ca bằng vai ${role}: ${e.message})`); }
      ok(ids.length === 3, `Dựng 3 phiếu: ${(await Promise.all(ids.map((id) => rpc('app_ca_get', { p_id: id })))).map((x) => x.status).join(', ')}`);
      await mo('#/quan-ly/nghi-lam-thay?tab=cho', '#db-page .x2p-board'); ok(/^#\/quan-ly\/duyet-buoi/.test(location.hash) && !$('.x2p-tabs[role]')?.getClientRects().length, `Đường cũ tự chuyển sang Duyệt theo buổi (${location.hash}) · ${W()}`);
      const buoi = async (o) => mo(`#/quan-ly/duyet-buoi?ca=${encodeURIComponent(`${day}|${o.shift}`)}`, '#db-x2 .x2p-board'), ca = (id) => $(`#db-x2 .x2p-ca[data-id="${id}"]`), K = () => $('#db-x2 .dbs');
      const gan = async (k, v) => { const x = K().querySelector(`[data-k="${k}"]`); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(80); };
      const luu = async (ms = 1800) => { K().querySelector('[data-luu=""]').click(); await sleep(ms); }, loiK = () => K()?.querySelector('.dbs-e:not([hidden])')?.textContent || '';
      await buoi(pick[0]);
      { const c0 = ca(ids[0]), e0 = c0?.querySelector('.cv-e'); ok(!!c0 && c0.classList.contains('x2p-in') && !!e0 && getComputedStyle(e0).display === 'none' && getComputedStyle(c0.querySelector('.cv-a')).display !== 'none', `Ca 1 nghỉ + 1 hỗ trợ ghép sẵn — chỉ hiện ô của người nghỉ, ô hỗ trợ ẩn · ${W()}`); }
      await buoi(pick[1]);
      { const c1 = ca(ids[1]), box = c1.querySelector('.cv-a'), sel = box.querySelector('.cv-reason'), chip = (k) => box.querySelector(`[data-rs="${k}"]`);
        // 30/12 (anh Tiến: "thêm nghỉ hẳn"): người có quyền Quản lý nhân viên (quyền nút Ngừng làm) thấy thêm nút Nghỉ hẳn sau 4 nút lý do
        const qlnv = !!(await rpc('app_me')).perms?.quan_ly_nhan_vien, nh = box.querySelector('[data-rs="nghi_han"]');
        ok(box.querySelectorAll('[data-rs]:not([data-rs="nghi_han"])').length === 4 && !!nh === qlnv && getComputedStyle(sel).display === 'none' && !box.querySelector('[data-dc]') && !!box.querySelector('[data-dcs]'), `4 nút lý do${qlnv ? ' + nút Nghỉ hẳn (có quyền Quản lý nhân viên)' : ', không có Nghỉ hẳn (không có quyền Quản lý nhân viên)'} + nút Đổi cơ sở dưới dòng tên, ô xổ xuống ẩn · ${W()}`);
        chip('bo_ca').click(); const a1 = sel.value === 'bo_ca' && chip('bo_ca').classList.contains('on') && !chip('tu_tim').classList.contains('on'); chip('ma_chay').click(); const a2 = sel.value === 'ma_chay' && !chip('bo_ca').classList.contains('on'); chip('ma_chay').click();
        ok(a1 && a2 && sel.value === '' && !box.querySelector('[data-rs].on'), 'Bấm nút lý do: chọn, đổi sang nút khác, bấm lần nữa để bỏ chọn');
        c1.querySelector('[data-one]').click(); await sleep(400); ok(c1.classList.contains('bad') && /Chưa chọn lý do/.test(c1.querySelector('.x2p-err').textContent), 'Chưa chọn lý do mà bấm Duyệt: báo đỏ, chưa duyệt'); }
      // sửa nhân sự: ca CHỜ KẾ TOÁN đọc bản đối soát, không lấy tạm phiếu gốc
      const okIds = [], badIds = []; for (const c of ids) { try { await rpc('app_ca_recon', { p_id: c }); okIds.push(c); } catch (e) { badIds.push(c); } }
      if (badIds.length) { const o = pick[ids.indexOf(badIds[0])]; await buoi(o); ca(badIds[0]).closest('.x2p-col').querySelector('[data-stadd]').click(); await wait(() => !!K(), 80);
        const rw = window.__LOG.filter((x) => x[0] === 'rpc' && x[1] === 'app_ca_recon_work' && x[2].p_id === badIds[0]).length; ok(!!K() && rw > 0, `Ca chờ kế toán: khung vẫn mở, đọc người làm từ bản đối soát (đọc ${rw} lần)`); K()?.querySelector('[data-dong]').click(); await sleep(200); }
      window.__KT_XONG = true; const idS = okIds[0] || ids[0], oS = pick[ids.indexOf(idS)], colS = () => ca(idS)?.closest('.x2p-col'); await buoi(oS);
      { const n0 = (await rpc('app_cv_get', { p_id: idS })).people.length; ok(!!colS()?.querySelector('[data-stadd]') && !!colS().querySelector('.x2p-pp [data-st]'), `Mỗi dòng tên có nút Sửa, cuối cột có + Thêm người · ${W()}`);
        colS().querySelector('[data-stadd]').click(); await wait(() => !!K(), 80); await sleep(200); let pk = K().querySelector('[name=emp]'); pk.value = pk.options[pk.options.length - 1].value; pk.dispatchEvent(new Event('change', { bubbles: true })); const added = Number(pk.value);
        await gan('i', '07:00'); await gan('o', '11:00'); await luu(500); ok(!!K() && /lý do sửa/i.test(loiK()), `Thêm người không ghi lý do: bị chặn — ${loiK()}`);
        await gan('why', 'Thử thêm người'); await luu(2000); let g = await rpc('app_cv_get', { p_id: idS }); ok(g.people.length === n0 + 1 && g.people.some((p) => p.employee_id === added && p.kind === 'ho_tro') && !!colS()?.querySelector(`[data-st="${idS}:${added}"]`), `Thêm người: ca có ${g.people.length} người nghỉ / hỗ trợ (trước ${n0}), bảng hiện người mới · ${txt('#x2p-msg')}`);
        colS().querySelector(`[data-st="${idS}:${added}"]`).click(); await wait(() => !!K(), 80); await sleep(200); await gan('why', 'Thử bỏ người'); K().querySelector('[data-bo]').click(); await sleep(2000);
        g = await rpc('app_cv_get', { p_id: idS }); ok(g.people.length === n0 && !colS()?.querySelector(`[data-st="${idS}:${added}"]`), `Bỏ khỏi ca: về ${g.people.length} người`);
        // ca đã duyệt Nhân sự → sửa xong tự duyệt lại
        const chk = async () => !!((await rpc('app_ca_get', { p_id: idS })).checks || {}).nhan_su; let e9 = ''; try { await rpc('app_ca_check', { p_id: idS, p_item: 'nhan_su', p_on: true }); } catch (e) { e9 = e.message; }
        if (!(await chk())) ok(role === 'qlt', `(vai ${role} không dựng được ca đã duyệt Nhân sự: ${e9})`);
        else { colS().querySelector('[data-stadd]').click(); await wait(() => !!K(), 80); await sleep(200); ok(/tự duyệt lại/i.test(K().textContent), 'Khung nhắc: ca đã duyệt Nhân sự, sửa xong web tự duyệt lại');
          pk = K().querySelector('[name=emp]'); pk.value = pk.options[pk.options.length - 1].value; pk.dispatchEvent(new Event('change', { bubbles: true })); const a5 = Number(pk.value); await gan('i', '07:00'); await gan('o', '11:00'); await gan('why', 'Thử tự duyệt lại'); await luu(2200);
          ok((await rpc('app_cv_get', { p_id: idS })).people.some((p) => p.employee_id === a5) && (await chk()) && /tự duyệt lại phần Nhân sự/.test(txt('#x2p-msg')), `Ca đã duyệt Nhân sự: thêm người lưu được và Nhân sự vẫn đã duyệt · ${txt('#x2p-msg')}`);
          colS().querySelector(`[data-st="${idS}:${a5}"]`).click(); await wait(() => !!K(), 80); await sleep(200); await gan('why', 'Thử bỏ người'); K().querySelector('[data-bo]').click(); await sleep(2200); ok((await rpc('app_cv_get', { p_id: idS })).people.length === n0 && (await chk()), 'Bỏ người vừa thêm: ca về như cũ, Nhân sự vẫn đã duyệt'); } }
      window.__KT_XONG = false;
      // duyệt một ca ngay trên bảng
      await buoi(pick[1]); { const c = ca(ids[1]); c.querySelector('[data-rs="tu_tim"]').click(); await sleep(150); c.querySelector('[data-one]').click(); await sleep(1800); ok((await rpc('app_cv_get', { p_id: ids[1] })).state === 'da_duyet', `${role}: chọn lý do rồi Duyệt ca này → Đã duyệt`); }
      r.push(`Khung: ${W()}`); ok(document.documentElement.scrollWidth <= innerWidth + 1, `Không tràn ngang · ${W()}`);
    } else {
      location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/nghi-lam-thay?tab=cho'; await sleep(2500);
      ok(!/nghi-lam-thay/.test(location.hash) && /Trang Nghỉ & làm thay đã bỏ/.test(document.body.innerText) && !$('.x2p-board') && !$('.x2p-ca'), `${role}: đường cũ báo trang đã bỏ, không hiện danh sách (${location.hash})`);
      ok(!$$('a').some((a) => /nghi-lam-thay/.test(a.getAttribute('href') || '')), `${role}: không còn đường nào dẫn tới trang cũ · ${W()}`);
    }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'duyệt nghỉ & làm thay', title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
