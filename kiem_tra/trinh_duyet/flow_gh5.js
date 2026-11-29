// Nhận hàng — 4 lỗi thao tác anh Tiến chốt sửa 29/11. role=chu (confirm=1), index.html + test/phone.html. Không dùng dữ liệu thật.
//  1. Gõ số lẻ bằng dấu chấm: "0.5" = nửa ký, "1.5" = 1,5; chấm theo sau đúng 3 chữ số = hàng nghìn ("4.517" = 4517).
//  2. Bấm nhầm "Không nhận được" thì gỡ được bằng nút "Nhận lại".
//  3. Mở lại báo nhận trong ngày rồi gửi lần nữa: ghi chú lý do lệch còn nguyên.
//  4. Lưu ảnh lỗi mạng rồi bấm lưu lại: món ghi tay không nhân đôi; lỗi rồi Huỷ ảnh thì món ghi tay cũng mất theo.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const shoot = async () => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 20);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg'));
    const inp = $('#gh-shot'); const dt = new DataTransfer(); dt.items.add(new File([b], 'a.jpg', { type: 'image/jpeg' })); inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true })); await wait('#gh-pick .gh-pickc', 50); await sleep(400);
  };
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const rowOf = (name) => all('#gh-pick .gh-sel').find((r) => txt(r).includes(name));
  const tick = async (name, qty, nt) => { const r = rowOf(name); r.querySelector('.gh-c').click(); await sleep(150); if (qty !== undefined) type(r.querySelector('.gh-q'), qty); await sleep(150);
    if (nt) type($(`#gh-pick .gh-note[data-n="${r.dataset.l}"] input`), nt); return r; };
  const extra = async (name, unit, qty) => { $('#gh-pick .gh-extra .gh-nadd').click(); await sleep(200); const nr = all('#gh-pick .gh-nr').pop();
    type(nr.querySelector('.gh-nn'), name); type(nr.querySelector('.gh-nu'), unit); type(nr.querySelector('.gh-nq'), qty); await sleep(150); };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc, sb } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); me.perms.ke_toan = true;
    const lines = [['Cam thử', 'Kg', 0.5], ['Nước cốt thử', 'ML', 4517], ['Sữa thử', 'Hộp', 2], ['Trà thử', 'Gói', 3], ['Đường thử', 'Can', 5]].map(([name, unit, qty], i) => ({ code: 'R' + i, name, unit, qty, price: 0, amount: 0 }));
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXGH5', ship_at: day + ' 08:15', total: 0, lines } });
    delete me.perms.ke_toan;
    const inv = async () => ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXGH5');
    const nLine = async (name) => (await inv()).lines.filter((l) => l.name === name).length;
    const id = (await inv()).id;
    const failUploadOnce = () => { const from0 = sb.storage.from.bind(sb.storage); let first = true;
      sb.storage.from = (b) => { const o = from0(b); const up = o.upload.bind(o); o.upload = async (...a) => { if (first) { first = false; return { error: { message: 'Mất mạng (giả lập)' } }; } return up(...a); }; return o; };
      return () => { sb.storage.from = from0; }; };
    location.hash = '#/hang-hoa/nhan?nhan=' + id; await wait('#gh-shot'); await sleep(800);

    // ---- 1. số lẻ gõ dấu chấm
    await shoot();
    let r = await tick('Cam thử', '0.5');
    check(!r.querySelector('.gh-q').classList.contains('gh-w'), 'Phiếu 0,5 kg, gõ "0.5": coi là khớp, không tô cam');
    r = await tick('Nước cốt thử', '4.517');
    check(!r.querySelector('.gh-q').classList.contains('gh-w'), 'Phiếu 4517 ML, gõ "4.517": vẫn hiểu là 4517');
    type(r.querySelector('.gh-q'), '4517'); await sleep(150);
    await extra('Món dư thử', 'Kg', '1.5');
    $('#gh-ps').click(); await sleep(2500);
    const ex = (await inv()).lines.find((l) => l.name === 'Món dư thử');
    check(ex && Number(ex.qty_received) === 1.5, 'Món ngoài phiếu gõ "1.5": lưu 1,5 (đang lưu ' + (ex ? ex.qty_received : 'không có') + ')');

    // ---- 2. gỡ "Không nhận được"
    all('.gh-none').find((b) => txt(b.closest('.gh-li')).includes('Sữa thử')).click(); await sleep(300);
    let f = all('dialog[open] form').pop(); f.nt.value = 'bấm nhầm'; f.requestSubmit(); await sleep(500);
    const undo = all('.gh-undo').find((b) => txt(b.closest('.gh-li')).includes('Sữa thử'));
    check(!!undo, 'Sau "Không nhận được": có nút "Nhận lại" ở món đó');
    undo?.click(); await sleep(400);
    check(all('.gh-none').some((b) => txt(b.closest('.gh-li')).includes('Sữa thử')), 'Bấm "Nhận lại": món quay về danh sách Chưa nhận');

    // ---- 4a. lưu ảnh lỗi mạng rồi bấm lưu lại
    await shoot();
    check(!!rowOf('Sữa thử'), 'Món vừa "Nhận lại" chọn được trong ảnh mới');
    if (rowOf('Sữa thử')) await tick('Sữa thử');
    await extra('Món dư hai', 'Hộp', '1');
    let restore = failUploadOnce();
    $('#gh-ps').click(); await sleep(2500);
    check(/Mất mạng/.test(txt($('#gh-pick .gh-err'))), 'Lỗi mạng khi lưu ảnh: báo lỗi, giữ khung để bấm lại');
    $('#gh-ps')?.click(); await sleep(2500); restore();
    check(await nLine('Món dư hai') === 1, 'Bấm lưu lại sau lỗi mạng: món ghi tay chỉ có 1 dòng (đang có ' + await nLine('Món dư hai') + ')');
    check(!$('#gh-pick .gh-pickc'), 'Bấm lưu lại: ảnh lưu xong, khung chọn món đóng');

    // ---- 4b. lỗi mạng rồi Huỷ ảnh
    await shoot();
    await extra('Món dư ba', 'Hộp', '1');
    restore = failUploadOnce();
    $('#gh-ps').click(); await sleep(2500); restore();
    $('#gh-pc')?.click(); await sleep(1500);
    check(await nLine('Món dư ba') === 0, 'Lỗi mạng rồi Huỷ ảnh: món ghi tay của ảnh đó không còn (đang có ' + await nLine('Món dư ba') + ')');

    // ---- 3. gửi, mở lại, gửi lần nữa: còn ghi chú
    await shoot();
    await tick('Trà thử'); await tick('Đường thử', '4', 'thiếu vì thùng rách');
    $('#gh-ps').click(); await sleep(2500);
    check(!txt($('#gh-pick .gh-err')), 'Lưu ảnh cuối được' + (txt($('#gh-pick .gh-err')) ? ' — ' + txt($('#gh-pick .gh-err')) : ''));
    $('#gh-dnone')?.click(); await sleep(300);
    f = all('dialog[open] form').pop(); if (f) { f.nt.value = 'tài xế quên'; f.requestSubmit(); await sleep(800); }
    check(await wait('#gh-send', 30), 'Tới được bước Xác nhận');
    $('#gh-send')?.click(); await sleep(2000);
    const n1 = (await inv()).receive_note || '';
    check(n1.includes('thùng rách'), 'Gửi lần 1: ghi chú có lý do lệch');
    location.hash = '#/hang-hoa/nhan?nhan=' + id; await wait('#gh-send', 60); await sleep(800);
    $('#gh-send')?.click(); await sleep(2000);
    const n2 = (await inv()).receive_note || '';
    check(n2.includes('thùng rách'), 'Mở lại rồi gửi lần 2: lý do lệch còn nguyên ("' + n2 + '")');
    check(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, 'Không tràn ngang');
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'gh5', title: seen.join(' · '), errs: fails });
};
