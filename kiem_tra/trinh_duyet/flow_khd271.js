// Tệp 271 (anh Tiến 03/12): phiếu giao không hoá đơn tạo trước · danh sách hàng hoá · mang trước một phần. confirm=1, index.html + test/phone.html. Dữ liệu giả.
//  role=chu / qlt / kt / ql: Danh sách hàng hoá (chu/qlt/kt sửa được, ql chỉ xem); tạo phiếu (chọn món từ danh sách, ghi số) → trang lần nhận 4 bước, Sửa / huỷ;
//                            nhận theo phiếu như hàng có hoá đơn (số trên phiếu) → chờ kế toán ghép; mang trước một phần: chọn → nhận phần trước → nhận nốt → đủ số.
//  role=nv: không còn nút tự gõ món nhận không hoá đơn, có dòng nhắc; gọi thẳng tạo phiếu / tự gõ món bị chặn; thấy phiếu giao để nhận.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push(l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  const setFiles = (inp, files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const setv = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const cv = document.createElement('canvas'); cv.width = 60; cv.height = 40; cv.getContext('2d').fillRect(0, 0, 60, 40);
  const img = () => new Promise((ok) => cv.toBlob((b) => ok(new File([b], 'hang.png', { type: 'image/png' })), 'image/png'));
  const tickAll = () => all('.gh-sel .gh-c').forEach((c) => { if (!c.disabled) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } });
  // chụp từng nhóm (tối đa 4 món / ảnh) tới khi hết món, rồi hoá đơn giao (nếu có bước đó)
  const chupHet = async () => { for (let k = 0; k < 6 && $('#gh-shot') && !$('#gh-send'); k++) { const c0 = all('.gh-th').length;
      setFiles($('#gh-shot'), [await img()]); await wait('.gh-pickc'); await sleep(300); tickAll(); $('#gh-ps').click();
      for (let i = 0; i < 40 && all('.gh-th').length === c0; i++) await sleep(100); await sleep(400);
      if ($('#gh-dshot') && !$('#gh-send')) { setFiles($('#gh-dshot'), [await img()]); await wait('#gh-send', 40); await sleep(500); } } };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const role = me.role;
    const P0 = { ...me.perms }; const full = () => Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); const back = () => { for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); };
    const r0 = me.role; const asChu = async (f) => { full(); me.role = 'chu'; try { return await f(); } finally { me.role = r0; back(); } };
    T.employee_branches = T.employee_branches || [];
    if (me.employee_id && !T.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) T.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 });
    // hoá đơn kho cũ (nguồn danh sách hàng hoá)
    await asChu(() => rpc('app_nh_create', { p: { branch_id: 2, doc_no: 'K270W0', ship_at: day + ' 06:00', total: 300000, lines: [
      { code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 2, price: 30000, amount: 60000 }, { code: 'V1', name: 'SỮA TƯƠI VINAMILK', unit: 'Hộp', qty: 10, price: 20000, amount: 200000 }, { code: 'D1', name: 'ĐƯỜNG BẮP', unit: 'Can', qty: 1, price: 40000, amount: 40000 }] } }));
    const ls = (id) => T.delivery_lines.filter((l) => l.invoice_id === id);

    if (role === 'nv') {
      await go('#/hang-hoa?cn=1', '#hh-list, .hh-wrap');
      check(!$('.gh-nohd') && !$('#hh-tao') && /báo quản lý tạo phiếu giao/.test(txt($('#hh-nv-khd'))), 'Nhân viên: không còn nút tự gõ món, có dòng nhắc báo quản lý tạo phiếu');
      let c1 = false; try { await rpc('app_gh_receipt_save', { p_id: null, p_branch: 1, p_lines: [{ name: 'Cam', unit: 'Kg', qty: 1 }], p_note: null }); } catch (e) { c1 = /Phiếu giao không hoá đơn/.test(e.message); }
      check(c1, 'Gọi thẳng tự gõ món nhận không hoá đơn: bị chặn');
      let c2 = false; try { await rpc('app_hh_khd_save', { p_id: null, p: { branch_id: 1, work_date: day, lines: [{ key: 'S1', qty: 1 }] } }); } catch (e) { c2 = true; }
      check(c2, 'Nhân viên gọi thẳng tạo phiếu giao: bị chặn');
      const pid = await asChu(() => rpc('app_hh_khd_save', { p_id: null, p: { branch_id: 1, work_date: day, note: 'giao sáng', lines: [{ key: 'S1', qty: 4 }, { key: 'V1', qty: 6 }] } }));
      await go('#/hang-hoa?cn=1', '#hh-list');
      const c = all('.hh-card').find((x) => /Phiếu giao không hoá đơn/.test(txt(x)));
      // 23/12 (hạng mục 10): từ web 2026.12.18.5 (đồng bộ giao diện 3 vai) bước 1 của thẻ đổi tên "Phiếu giao (quản lý tạo)" → "Lên phiếu"; kiểm đủ tên 4 bước
      check(!!c && /NHẬN HÀNG/.test(txt(c)) && /giao sáng/.test(txt(c)) && /Lên phiếu/.test(txt(c)) && /Nhận hàng \+ ảnh/.test(txt(c)) && /Quản lý soát/.test(txt(c)) && /Kế toán soát/.test(txt(c)), 'Nhân viên thấy phiếu giao (4 bước, ghi chú) + nút Nhận hàng');
      await go('#/hang-hoa/nhan?nhan=' + pid, '#gh-recv .gh-prog');
      check(/phiếu giao không hoá đơn/i.test(txt($('#gh-recv h1'))) && /phiếu 4/.test(txt($('#gh-recv'))) && !/Đơn giá|đ\b/.test(txt($('#gh-recv'))), 'Màn nhận: so với số trên phiếu, không có giá');
      check(ngang(), 'Trang nhân viên không tràn ngang');
    } else {
      const ed = ['chu', 'ql_tong', 'ke_toan'].includes(role);
      // ---- danh sách hàng hoá
      await go('#/hang-hoa/phieu-giao?ds=1', '#pg-list');
      check(all('#pg-list .pg-it').length >= 3 && /NƯỚC CỐT SẢ/.test(txt($('#pg-list'))), 'Danh sách hàng hoá: món lấy từ hoá đơn kho');
      check(ed === !!$('#pg-add') && ed === all('.pg-off').length > 0, ed ? 'Chủ / QLT / KT: có Ngừng dùng + Thêm món tay' : 'Quản lý quán: chỉ xem, không sửa');
      if (ed) {
        $('#pg-aok').click(); await sleep(600); check(/Ghi tên món/.test(txt($('#pg-aerr'))), 'Thêm món tay thiếu tên: báo lỗi');
        setv($('#pg-an'), 'Siro vải thử'); setv($('#pg-au'), 'Chai'); $('#pg-aok').click(); await wait('#pg-list', 50); await sleep(1500);
        check(/SIRO VẢI THỬ/.test(txt($('#pg-list'))) && /thêm tay/i.test(txt($('#pg-list'))), 'Thêm món tay: hiện trong danh sách, nhãn thêm tay');
        const off = all('.pg-off').find((b) => /ĐƯỜNG BẮP/.test(txt(b.closest('.pg-it')))); off.click(); await sleep(1800);
        check(/Ngừng dùng/i.test(txt(all('.pg-it').find((x) => /ĐƯỜNG BẮP/.test(txt(x))))), 'Ngừng dùng ĐƯỜNG BẮP');
        setv($('#pg-tim'), 'sua'); await sleep(200); check(all('#pg-list .pg-it').filter((x) => !x.hidden).length === 1, 'Tìm không dấu "sua" ra 1 món');
      } else await asChu(() => rpc('app_hh_item_off', { p_key: 'D1', p_off: true }));
      check(ngang(), 'Danh sách hàng hoá không tràn ngang');
      // ---- tạo phiếu giao không hoá đơn
      await go('#/hang-hoa?cn=1', '#hh-list');
      check(!!$('#hh-tao') && !!$('#hh-dsmon') && !$('a[href*="nhan=moi"]'), 'Trang Nhận hàng: nút Tạo phiếu giao + Danh sách hàng hoá, bỏ nút nhận không hoá đơn cũ');
      $('#hh-tao').click(); await wait('#pg-form'); await sleep(800);
      check($('#pg-cs').value === '1', 'Tạo phiếu: chọn sẵn cơ sở đang xem');
      $('#pg-save').click(); await sleep(400); check(/ít nhất 1 món/.test(txt($('#pg-err'))), 'Chưa chọn món: báo lỗi');
      setv($('#pg-q'), 'duong'); await sleep(300); check(/ngừng dùng/.test(txt($('#pg-pick'))) && !$('#pg-pick .pg-add1'), 'Món ngừng dùng không hiện để chọn');
      setv($('#pg-q'), 'sa'); await sleep(300); $$add('NƯỚC CỐT SẢ'); await sleep(200);
      setv($('#pg-q'), 'sua'); await sleep(300); $$add('SỮA TƯƠI'); await sleep(200);
      $('#pg-save').click(); await sleep(400); check(/Ghi số lượng/.test(txt($('#pg-err'))), 'Thiếu số lượng: báo lỗi');
      setv(all('.pg-qty')[0], '4'); setv(all('.pg-qty')[1], '24'); setv($('#pg-note'), 'kho giao trước 9h');
      check(ngang(), 'Màn tạo phiếu không tràn ngang');
      $('#pg-save').click(); await wait('#hh-head', 80); await sleep(1500);
      const pid = Number(new URLSearchParams(location.hash.split('?')[1]).get('id'));
      check(pid && /Phiếu giao không hoá đơn/.test(txt($('#hh-head'))) && all('#hh-head .ivt-b').length === 6 && $('#hh-head .ivt-bs')?.dataset.dang === '2' && /Giao chưa có hoá đơn/.test(txt($('#hh-head .ivt-b[data-b="phieu"]'))) && /kho giao trước 9h/.test(txt($('#hh-plan'))), 'Tạo xong: trang lần nhận ghi Phiếu giao không hoá đơn, thanh 6 bước (18/12) đứng ở bước 2 Nhận hàng, ghi chú');
      check(ls(pid).map((l) => `${l.name}=${l.qty_plan}`).join(',') === 'NƯỚC CỐT SẢ=4,SỮA TƯƠI VINAMILK=24' && ls(pid).every((l) => l.qty_invoice == null), 'Máy chủ: món đúng tên kho, số trên phiếu, chưa có số hoá đơn');
      check(!!$('#hh-sua-phieu'), 'Có nút Sửa / huỷ phiếu giao');
      $('#hh-sua-phieu').click(); await wait('#pg-form'); await sleep(800);
      setv(all('.pg-qty')[0], '5'); $('#pg-save').click(); await wait('#hh-head', 80); await sleep(1200);
      check(Number(ls(pid)[0].qty_plan) === 5, 'Sửa phiếu: lưu số mới');
      // ---- nhận theo phiếu (như hàng có hoá đơn)
      full();
      await go('#/hang-hoa/nhan?nhan=' + pid, '#gh-recv .gh-prog');
      check(/phiếu giao không hoá đơn/i.test(txt($('#gh-recv h1'))) && /phiếu 5/.test(txt($('#gh-recv'))) && /phiếu 24/.test(txt($('#gh-recv'))), 'Màn nhận: hiện số trên phiếu giao để so');
      await chupHet();
      check(!!$('#gh-send') && /ĐÃ NHẬN ĐỦ/.test(txt($('#gh-send'))), 'Chụp xong + hoá đơn giao: nút Đã nhận đủ');
      $('#gh-send').click(); await sleep(2500);
      const D = T.delivery_invoices.find((x) => x.id === pid);
      check(D.state === 'cho_hoa_don' && ls(pid).every((l) => Number(l.qty_received) === Number(l.qty_plan)), 'Gửi xong: chờ kế toán ghép hoá đơn, số nhận đúng phiếu');
      // kế toán ghép: tên trùng nên khớp hết
      await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'K270W1', ship_at: day + ' 07:00', total: 630000, merge_id: pid, lines: [{ code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 5, price: 30000, amount: 150000 }, { code: 'V1', name: 'SỮA TƯƠI VINAMILK', unit: 'Hộp', qty: 24, price: 20000, amount: 480000 }] } });
      check(ls(pid).every((l) => l.qty_invoice != null && Number(l.qty_invoice) === Number(l.qty_received)), 'Ghép hoá đơn kho: cả 2 món khớp, không món ngoài phiếu');
      back();
      // ---- mang trước một phần (hàng có hoá đơn kho)
      const hid = await asChu(() => rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'K270W2', ship_at: day + ' 08:00', total: 260000, lines: [
        { code: 'C9', name: 'CÀ PHÊ HẠT THỬ', unit: 'Kg', qty: 10, price: 10000, amount: 100000 }, { code: 'V1', name: 'SỮA TƯƠI VINAMILK', unit: 'Hộp', qty: 6, price: 20000, amount: 120000 }, { code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 2, price: 20000, amount: 40000 }] } }));
      await go('#/hang-hoa?id=' + hid, '#hh-head');
      check(!!$('#hh-truoc'), 'Hàng có hoá đơn đang chuyển: nút Mang trước một phần');
      $('#hh-truoc').click(); await wait('#pg-truoc'); await sleep(700);
      const q = all('#pg-truoc .pg-qty'); setv(q[0], '11'); $('#pg-tsave').click(); await sleep(500); check(/tới số trên hoá đơn/.test(txt($('#pg-err'))), 'Mang trước quá số hoá đơn: báo lỗi');
      setv(q[0], '4'); setv(q[1], '6'); setv(q[2], '0'); check(/còn lại giao sau 6/.test(txt($('#pg-truoc'))), 'Hiện số còn lại giao sau');
      check(ngang(), 'Màn mang trước không tràn ngang');
      $('#pg-tsave').click(); await wait('#hh-head', 80); await sleep(1200);
      check(/Mang trước 2 món/.test(txt($('#hh-truoc-st'))), 'Trang lần nhận: ghi Mang trước 2 món, chờ nhân viên nhận');
      full();
      await go('#/hang-hoa/nhan?nhan=' + hid, '#gh-recv .gh-prog');
      check(!!$('#gh-p1') && /Nhận phần mang trước/i.test(txt($('#gh-recv h1'))) && /mang trước 4/.test(txt($('#gh-recv'))) && !/NƯỚC CỐT SẢ/.test(txt($('#gh-recv'))), 'Phần mang trước: chỉ 2 món, so với số mang trước');
      await chupHet(); check(/ĐÃ NHẬN PHẦN MANG TRƯỚC/.test(txt($('#gh-send'))) && !/Hoá đơn giao/.test(txt($('.gh-steps'))), 'Phần mang trước: không cần hoá đơn giao, nút Đã nhận phần mang trước');
      $('#gh-send').click(); await sleep(2500);
      const H = T.delivery_invoices.find((x) => x.id === hid);
      check(H.state === 'dang_chuyen' && !!H.truoc_recv_at && Number(ls(hid)[0].qty_truoc_nhan) === 4, 'Đã nhận phần trước: vẫn đang chuyển, lưu số phần trước');
      await go('#/hang-hoa/nhan?nhan=' + hid, '#gh-recv .gh-prog');
      check(!!$('#gh-p2') && /còn lại 6/.test(txt($('#gh-recv'))) && /còn lại 2/.test(txt($('#gh-recv'))), 'Phần còn lại: cà phê còn 6, sả còn 2');
      check(!all('.gh-li').some((x) => /SỮA TƯƠI/.test(txt(x))), 'Phần còn lại: sữa đã mang đủ, không phải nhận nữa');
      await chupHet(); $('#gh-send').click(); await sleep(2500);
      check(H.state === 'da_nhan' && ls(hid).map((l) => Number(l.qty_received)).join(',') === '10,6,2', 'Nhận nốt: đủ số hoá đơn (10, 6, 2), chờ quản lý đối soát');
      back();
    }
  } catch (e) { fails.push('LỖI ' + (e && e.stack || e)); }
  out.push({ route: 'khd270', title: seen.join(' · '), errs: fails });
  function $$add(name) { const b = all('#pg-pick .pg-it').find((x) => txt(x).includes(name))?.querySelector('.pg-add1'); if (b) b.click(); else fails.push('Không thấy món để chọn: ' + name); }
};
