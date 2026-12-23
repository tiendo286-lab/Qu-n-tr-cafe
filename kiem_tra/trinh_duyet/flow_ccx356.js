// Bài thử 23/12/2026 (tệp 356): trang "Chốt ca thành công" (#/ca/xong?id=). Phiếu đã gửi dựng sẵn trong dữ liệu giả (số thử, tên giả):
// đủ khung · kết quả tiền (nhân viên trong ca nhận ket_qua, quản lý / Chủ nhận money) · nút Tải ảnh (chia sẻ tệp / tải tệp, tên đúng, ảnh PNG) ·
// dòng dẫn từ phiếu đã gửi · máy chủ chưa chạy tệp 356 (__CU356) · phiếu chưa gửi · người ngoài ca (&ngoaica=1) không thấy tiền. role = nv / ql / chu.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)]; const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const wait = async (f, n = 120) => { for (let i = 0; i < n; i++) { if (typeof f === 'string' ? $(f) : f()) return true; await sleep(100); } return false; };
  const rong = () => document.documentElement.scrollWidth <= innerWidth + 1;
  const toi = async (h, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = h; await wait(sel, 150); await sleep(500); };
  const txt = (s) => (($(s) || {}).textContent || '').replace(/\s+/g, ' ').trim();
  const ngoai = !!new URLSearchParams(location.search).get('ngoaica');
  window.alert = () => {};
  try {
    await wait('#root .page-head, #root h1, #root .appbar, #root .m-foot', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA: T } = await import('../test/data.js'); const { state } = await import('../js/app.js');
    const me = state.me; const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const ov = (await rpc('app_ca_overview', { p_date: day })).filter((x) => !/full\s*time/i.test(x.shift));
    const br = ov[0].branch_id, sh = ov[0].shift;
    const id = await rpc('app_ca_open', { p_branch: br, p_date: day, p_shift: sh });
    const R = T.shift_reports.find((x) => x.id === id);
    const emps = T.employees.filter((e) => e.id !== me.employee_id).slice(0, 2);
    Object.assign(R, { status: 'hoan_thanh', completed_by: me.account_id, completed_at: day + ' 12:31:53', opening_cash: 1000000, ipos_opening: 1000000,
      pos_cash: 3078000, pos_transfer: 2270000, total_revenue: 5348000, cash_counted: 3687000, reported_transfer: 2250000, goods_status: 'khong' });
    T.shift_report_moves.push({ id: 90001, report_id: id, kind: 'tien_mat', note: 'Chi mua đá thử', amount: -36000, sort_order: 0 },
      { id: 90002, report_id: id, kind: 'tien_mat', note: 'Thu khách gửi lại thử', amount: 120000, sort_order: 1 });
    const nd = Math.max(0, ...T.shift_debts.map((x) => x.id)) + 1;
    T.shift_debts.push({ id: nd, branch_id: br, report_id: id, table_name: 'Bàn 17 thử', amount: 68000, kind: 'muon', grp: 'khach', created_at: day + ' 10:00:00' });
    T.handover_items.push({ id: Math.max(0, ...T.handover_items.map((x) => x.id)) + 1, branch_id: br, report_id: id, content: 'Máy xay số 2 kêu to (thử)', created_by: me.account_id, created_at: day + ' 12:00:00' });
    T.shift_report_staff = T.shift_report_staff.filter((x) => x.report_id !== id);
    T.shift_report_staff.push({ report_id: id, employee_id: me.employee_id || emps[0].id, source: 'lich', role: '', worked: 1, time_in: '07:00', time_out: '12:30' },
      { report_id: id, employee_id: emps[1].id, source: 'lich', role: '', worked: 0, absent_reason: 'ốm' });

    // 1) trang Chốt ca thành công đủ khung
    await toi('#/ca/xong?id=' + id, '#cx-ok');
    ok(/Chốt ca thành công/.test(txt('#cx-ok')) && /Gửi phiếu lúc 12:31/.test(txt('#cx-ok')), `đầu trang: Chốt ca thành công, giờ gửi (${txt('#cx-ok').slice(0, 90)})`);
    if (ngoai) {
      ok(!!$('[data-an-tien]') && !$('#cx-tien') && !$('#cx-kq') && !$('#cx-tc') && !$('#cx-no'), 'người ngoài ca: dòng báo ẩn tiền, không khung tiền nào');
      ok(!/3\.687\.000|5\.348\.000|Bàn 17 thử/.test($('#cx').textContent), 'người ngoài ca: không lộ số tiền / khách nợ');
      ok(!!$('#cx-nguoi') && !!$('#cx-bg') && /Máy xay số 2/.test(txt('#cx-bg')), 'người ngoài ca: vẫn thấy người làm, bàn giao');
    } else {
      ok(['#cx-kq', '#cx-tien', '#cx-tc', '#cx-no', '#cx-nguoi', '#cx-bg', '#cx-hang'].every((s) => $(s)), 'đủ 7 khung: kết quả tiền, tiền, thu chi, khách nợ, người làm, bàn giao, nhận hàng');
      ok($$('#cx-kq .pill').length === 2 && /khớp|lệch/.test(txt('#cx-kq')), `kết quả tiền có số máy chủ (${me.perms.doi_soat ? 'money' : 'ket_qua'}): ${txt('#cx-kq').slice(0, 80)}`);
      ok(/Đếm được\s*3\.687\.000/.test(txt('#cx-tien')) && /Tổng doanh thu Fabi\s*5\.348\.000/.test(txt('#cx-tien')), 'khung tiền: đếm được, tổng doanh thu');
      ok(/Chi mua đá thử/.test(txt('#cx-tc')) && /−36\.000/.test(txt('#cx-tc')) && /\+120\.000/.test(txt('#cx-tc')), 'thu chi từng khoản, có dấu');
      ok(/Bàn 17 thử/.test(txt('#cx-no')) && /68\.000/.test(txt('#cx-no')), 'khách nợ mới');
      ok(!/Phải có|Phải nhận|Khác \(phiếu chi/.test(txt('#cx-tien')), 'khung tiền không có dòng tự suy Phải có / Khác (rà soát 23/12: lộ lương người khác)');
    }
    if (ngoai) ok(/Lý do: ốm/.test(txt('#cx-nguoi')) && /Nghỉ/.test(txt('#cx-nguoi')) && !/07:00/.test(txt('#cx-nguoi')), `người ngoài ca: thấy tên + người nghỉ, không thấy giờ (tệp 345 bỏ giờ) (${txt('#cx-nguoi').slice(0, 90)})`);
    else ok(/Lý do: ốm/.test(txt('#cx-nguoi')) && /Nghỉ/.test(txt('#cx-nguoi')) && /07:00 – 12:30/.test(txt('#cx-nguoi')), 'người làm: giờ, người nghỉ có lý do');
    ok(/Không nhận hàng/.test(txt('#cx-hang')), 'nhận hàng kho tổng');
    const tb = $('.tabbar'); ok(!tb || getComputedStyle(tb).display === 'none', 'ẩn thanh dưới cho gọn'); ok(rong(), 'trang thành công: không tràn ngang');

    // 2) Tải ảnh: có chia sẻ tệp → bảng chia sẻ nhận đúng tệp
    const ten = `${String(ov[0].branch_code || R0code()).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, (c) => (c === 'đ' ? 'd' : 'D')).replace(/[^A-Za-z0-9]/g, '')}`;
    function R0code() { return (T.branches.find((b) => b.id === br) || {}).code || ''; }
    let got = null; const cs = navigator.canShare, sh0 = navigator.share;
    navigator.canShare = () => true; navigator.share = async (d) => { got = d.files[0]; };
    $('#cx-tai').click(); await wait(() => got, 100);
    ok(got && got.type === 'image/png' && got.size > 10000, `chia sẻ: ảnh PNG (${got ? got.type + ' · ' + got.size + ' byte' : 'không có tệp'})`);
    ok(got && new RegExp(`^${ten}_[A-Za-z]+_${day.slice(8, 10)}-${day.slice(5, 7)}\\.png$`).test(got.name), `tên tệp dạng QUÁN_Ca_dd-mm.png (${got?.name})`);
    // bấm Huỷ ở bảng chia sẻ → không báo lỗi
    navigator.share = async () => { const e = new Error('huỷ'); e.name = 'AbortError'; throw e; };
    $('#cx-tai').click(); await sleep(1500); ok(!$('.saved.err, .toast.err, .saved-err') && !$('#cx-tai').disabled, 'bấm Huỷ chia sẻ: không báo lỗi, nút bấm lại được');
    // không có chia sẻ → tải tệp
    navigator.canShare = undefined; let dl = null; const ac = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) dl = this.download; else ac.call(this); };
    $('#cx-tai').click(); await wait(() => dl, 100); HTMLAnchorElement.prototype.click = ac; navigator.canShare = cs; navigator.share = sh0;
    ok(dl && dl === got?.name, `không có chia sẻ: tải tệp cùng tên (${dl})`);

    // 2b) lý do nghỉ rất dài: trang không tràn ngang, ảnh vẫn tạo được (rà soát 23/12)
    const nghiDong = T.shift_report_staff.find((x) => x.report_id === id && !x.worked);
    nghiDong.absent_reason = 'Nghỉ ốm có giấy của bác sĩ, đã báo quản lý từ tối hôm trước và nhờ bạn trong ca làm thay giúp phần pha chế buổi sáng';
    await toi('#/ca/xong?id=' + id, '#cx-nguoi');
    ok(rong() && /Lý do: Nghỉ ốm có giấy/.test(txt('#cx-nguoi')), 'lý do nghỉ rất dài: hiện đủ, không tràn ngang');
    let got2 = null; navigator.canShare = () => true; navigator.share = async (d) => { got2 = d.files[0]; };
    $('#cx-tai').click(); await wait(() => got2, 100); navigator.canShare = cs; navigator.share = sh0;
    ok(got2 && got2.type === 'image/png' && got2.size > 10000, 'lý do nghỉ rất dài: ảnh vẫn tạo được');
    nghiDong.absent_reason = 'ốm';

    // 3) phiếu đã gửi có dòng dẫn sang trang này
    await toi('#/ca/phieu?id=' + id, '.cx-vao, .pc-head');
    const vao = $('.cx-vao'); ok(vao && vao.getAttribute('href') === '#/ca/xong?id=' + id && /Đã gửi phiếu lúc 12:31/.test(vao.textContent), `phiếu đã gửi có dòng "Xem trang Chốt ca thành công" (${vao?.textContent.replace(/\s+/g, ' ').slice(0, 80) || '-'})`);
    ok(!document.body.classList.contains('cx-chup'), 'rời trang: thanh dưới hiện lại'); ok(rong(), 'phiếu có dòng dẫn: không tràn ngang');
    vao?.click(); await wait('#cx-ok', 100); ok(location.hash.startsWith('#/ca/xong'), 'bấm dòng dẫn: tới trang Chốt ca thành công');

    // 4) máy chủ chưa chạy tệp 356: nhân viên không có số, không lỗi
    if (!ngoai) {
      window.__CU356 = 1; await toi('#/ca/xong?id=' + id, '#cx-kq');
      if (me.perms.doi_soat) ok($$('#cx-kq .pill').length === 2, 'máy chủ cũ: quản lý vẫn có số (money)');
      else ok($$('#cx-kq .pill').length === 0 && /Quản lý sẽ đối soát/.test(txt('#cx-kq')) && !/Phải có/.test(txt('#cx-tien')), `máy chủ cũ: nhân viên thấy "Quản lý sẽ đối soát", không số lệch (${txt('#cx-kq').slice(0, 60)})`);
      window.__CU356 = 0;
    }

    // 5) phiếu chưa gửi
    const id2 = await rpc('app_ca_open', { p_branch: br, p_date: day, p_shift: ov.find((x) => x.branch_id === br && x.shift !== sh)?.shift || sh });
    if (id2 !== id) { T.shift_reports.find((x) => x.id === id2).status = 'dang_chot'; await toi('#/ca/xong?id=' + id2, '#cx-chua, #cx-ok');
      ok(!!$('#cx-chua') && !$('#cx-ok') && /chưa gửi/.test(txt('#cx-chua')), 'phiếu chưa gửi: báo chưa gửi, không trang thành công'); ok(rong(), 'phiếu chưa gửi: không tràn ngang'); }
  } catch (e) { r.push('LỖI flow ' + e.message); }
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 'ccx356', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong });
};
