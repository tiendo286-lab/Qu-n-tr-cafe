// Tệp 355 (anh Tiến 23/12/2026): quy đổi đơn vị cho món kho xuất hai đơn vị. confirm=1, index.html + test/phone.html. Dữ liệu giả.
//  role=chu / ql / nv: phiếu thiếu "Cafe đen thử" (mã NVL049) 2 Can → tab Giao bù: dòng có ô chọn đơn vị (Can / ML), mặc định Can + số 2;
//    đổi sang ML → số tự thành 5.000; gõ 6.000 ML → chặn (quá số nợ); gõ 2.500 ML → lưu, kho còn nợ 1 Can; món không quy đổi không có ô chọn.
//  role=chu: Tạo phiếu giao: món NVL049 hiện "Can / ML", thêm vào phiếu có ô chọn đơn vị; chọn ML → lưu → dòng phiếu ghi ML. Không tràn ngang.
const duAnh = async (id) => { const { DATA } = await import('../test/data.js'); DATA.delivery_receipt_photos ||= []; DATA.delivery_photo_lines ||= [];
  const L = DATA.delivery_lines.filter((l) => l.invoice_id === id && !DATA.delivery_photo_lines.some((x) => x.line_id === l.id)); if (!L.length) return;
  const pid = 98000 + id; if (!DATA.delivery_receipt_photos.some((p) => p.id === pid)) DATA.delivery_receipt_photos.push({ id: pid, invoice_id: id, path: 'gh' + id + '/qd355.jpg', created_at: '2026-01-01 08:00:00' });
  L.forEach((l) => DATA.delivery_photo_lines.push({ photo_id: pid, line_id: l.id })); };
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const pickU = (sel, v) => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); };
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  const shoot = async () => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 20);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg'));
    const inp = $('#gb-shot'); const dt = new DataTransfer(); dt.items.add(new File([b], 'a.jpg', { type: 'image/jpeg' })); inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true })); await wait('#gb-pick .gh-pickc', 50); await sleep(400);
  };
  const rowOf = (name) => all('#gb-pick .gh-sel').find((r) => txt(r).includes(name));
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me');
    if (me.role === 'ql' && me.employee_id) { DATA.employee_branches ||= []; if (!DATA.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) DATA.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); }
    // dựng: phiếu thiếu Cafe đen thử 2 Can (mã NVL049, có quy đổi) + Cam thử 2 Kg (không quy đổi), đã đối soát xong (mượn quyền để dựng, trả lại ngay)
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true });
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXQD', ship_at: day + ' 08:15', total: 0, lines: [{ code: 'NVL049', name: 'Cafe đen thử', unit: 'Can', qty: 3, price: 0, amount: 0 }, { code: 'G9', name: 'Cam thử', unit: 'Kg', qty: 5, price: 0, amount: 0 }] } });
    const d0 = ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXQD'); const [l1, l2] = d0.lines.map((l) => l.id);
    await rpc('app_gh_deliv', { p_id: d0.id, p_path: 'gh' + d0.id + '/hd.jpg', p_note: null });
    await rpc('app_gh_receive', { p_id: d0.id, p_lines: [{ id: l1, qty: 1 }, { id: l2, qty: 3 }], p_note: 'thiếu' });
    await rpc('app_nh_check', { p_line: l1, p_qty: null, p_note: null }); await rpc('app_nh_check', { p_line: l2, p_qty: null, p_note: null });
    await duAnh(d0.id); await rpc('app_gh_recon_done', { p_id: d0.id });
    for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);

    // ---- Giao bù: chọn đơn vị
    await go('#/hang-hoa/giao-bu?cn=1', '#gb-page');
    check(/Cafe đen thử/.test(txt($('#gb-owed'))) && /còn thiếu 2 Can/.test(txt($('#gb-owed'))), 'Kho còn nợ Cafe đen thử 2 Can');
    await shoot();
    let r = rowOf('Cafe đen thử'); const rc = rowOf('Cam thử');
    check(!!r?.querySelector('.gh-u') && !rc?.querySelector('.gh-u'), 'Món có quy đổi có ô chọn đơn vị; món không quy đổi thì không');
    const su = r.querySelector('.gh-u');
    check(su.disabled && [...su.options].map((o) => o.value).join('/') === 'Can/ML', `Ô đơn vị: Can / ML, khoá khi chưa tick (${[...su.options].map((o) => o.value).join('/')})`);
    r.querySelector('.gh-c').click(); await sleep(200);
    check(!su.disabled && su.value === 'Can' && r.querySelector('.gh-q').value === '2', `Tick: mặc định Can, số 2 (${su.value} ${r.querySelector('.gh-q').value})`);
    pickU(su, 'ML'); await sleep(200);
    check(/^5[.,]?000$/.test(r.querySelector('.gh-q').value), `Đổi sang ML: số tự thành 5.000 (${r.querySelector('.gh-q').value})`);
    type(r.querySelector('.gh-q'), '6000'); await sleep(200);
    check(r.querySelector('.gh-q').classList.contains('gh-w'), 'Gõ 6.000 ML (quá 2 Can): ô số tô vàng');
    $('#gb-ps').click(); await sleep(600);
    check(/kho chỉ còn nợ 2 Can/.test(txt($('#gb-pick .gh-err'))), `Lưu 6.000 ML: bị chặn (${txt($('#gb-pick .gh-err'))})`);
    type(r.querySelector('.gh-q'), '2500'); await sleep(200); $('#gb-ps').click(); await sleep(2500);
    await wait('#gb-mine', 60);
    check(/còn thiếu 1 Can/.test(txt($('#gb-owed'))) && /đã nhận bù 1\/2/.test(txt($('#gb-owed'))), 'Lưu 2.500 ML: kho còn nợ 1 Can (' + txt($('#gb-owed')).slice(0, 140) + ')');
    check(/Cafe đen thử · 1 Can/.test(txt($('#gb-mine'))), `Đã nhận bù hôm nay ghi 1 Can (${txt($('#gb-mine')).slice(0, 120)})`);
    { const it = (DATA.delivery_bu_items || []).filter((x) => x.line_id === l1).at(-1); check(it && Number(it.qty) === 1, `Máy chủ ghi 1 (đơn vị món nợ) (${it && it.qty})`); }
    let bad = ''; try { await rpc('app_gh_bu_receive', { p_branch: 1, p_path: 'gb1/x.jpg', p_items: [{ followup_id: (DATA.delivery_followups.find((f) => f.line_id === l1) || {}).id, qty: 1, unit: 'Kg' }] }); } catch (e) { bad = e.message; }
    if (me.perms.chot_ca) check(/không đổi được Kg/.test(bad), `Đơn vị không đổi được (Kg): bị chặn (${bad})`);
    check(ngang(), 'Tab Giao bù không tràn ngang');

    // ---- Tạo phiếu giao: chọn đơn vị
    if (me.role === 'chu') {
      await go('#/hang-hoa/phieu-giao?tao=1', '#pg-cs');
      type($('#pg-q'), 'cafe den thu'); await sleep(400);
      const it = all('#pg-pick .pg-it').find((x) => /Cafe đen thử/.test(txt(x)));
      check(it && /Can \/ ML/.test(txt(it)), `Danh sách tìm món: hiện "Can / ML" (${txt(it)})`);
      it.querySelector('.pg-add1').click(); await sleep(400);
      const sel = $('#pg-lines .pg-dv');
      check(!!sel && sel.value === 'Can', `Món thêm vào phiếu có ô chọn đơn vị, mặc định Can (${sel && sel.value})`);
      pickU(sel, 'ML'); type($('#pg-lines .pg-qty'), '1000');
      const cs = $('#pg-cs'); cs.value = '1'; cs.dispatchEvent(new Event('change', { bubbles: true }));
      check(ngang(), 'Trang Tạo phiếu giao không tràn ngang');
      $('#pg-save').click(); for (let i = 0; i < 40 && !/[?&]id=/.test(location.hash); i++) await sleep(100); await sleep(500);
      const inv = DATA.delivery_invoices.filter((x) => x.kind === 'khong_hd').at(-1);
      const ln = inv && DATA.delivery_lines.find((l) => l.invoice_id === inv.id && /Cafe đen thử/.test(l.name));
      check(ln && ln.unit === 'ML' && Number(ln.qty_plan) === 1000, `Lưu phiếu: dòng ghi 1000 ML (${ln && ln.qty_plan} ${ln && ln.unit})`);
      let e2 = ''; try { await rpc('app_hh_khd_save', { p_id: null, p: { branch_id: 1, work_date: day, note: '', lines: [{ key: 'NVL049', qty: 1, unit: 'Kg' }] } }); } catch (e) { e2 = e.message; }
      check(/không dùng được đơn vị "Kg"/.test(e2), `Đơn vị lạ khi lưu phiếu: bị chặn (${e2})`);
    }
  } catch (e) { fails.push('✗ lỗi: ' + (e && e.message)); }
  out.push({ route: 'flow_qd355', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
