// Rà soát giao hàng đợt 4 (22/12/2026, anh Tiến chọn "Làm nhóm nhỏ + gửi số nhóm tiền"): màn nhân viên nhận hàng. role=chu | nv (confirm=1), máy tính + --phone. Không dùng dữ liệu thật.
//  ① số lẻ: phiếu 0,0855 Kg → ô điền sẵn đủ "0,0855" (không làm tròn 0,086), không tô cam, không bắt ghi chú
//  ② hàng một món chia nhiều chỗ: ảnh sau tick lại được món đã chụp (khung "Món đã chụp ảnh"), không phải thêm món ngoài phiếu
//  ③ "+ Món KHÔNG có trong phiếu" trùng tên món đã có trên phiếu → báo, không tạo dòng mới
//  ④ ĐVT món ngoài phiếu không được có chữ số ("Kg0,5"); tên trùng món kho từng giao → ĐVT tự theo kho, không sửa được
//  ⑤ số gấp ≥ 10 lần số phiếu ("1.000" khi phiếu 10) → hỏi lại; bấm Không thì chưa lưu
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const shoot = async () => {
    $('#gh-pick') && ($('#gh-pick').innerHTML = '');
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 20);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg'));
    const inp = $('#gh-shot'); const dt = new DataTransfer(); dt.items.add(new File([b], 'a.jpg', { type: 'image/jpeg' })); inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true })); await wait('#gh-pick .gh-pickc', 50); await sleep(400);
  };
  const type = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const rowOf = (name, sel = '.gh-sel') => all(`#gh-pick ${sel}`).find((r) => txt(r).includes(name));
  const extra = async (name, unit, qty) => { $('#gh-pick .gh-extra .gh-nadd').click(); await sleep(200); const nr = all('#gh-pick .gh-nr').pop();
    type(nr.querySelector('.gh-nn'), name); await sleep(100); if (unit !== null) type(nr.querySelector('.gh-nu'), unit); type(nr.querySelector('.gh-nq'), qty); await sleep(150); return nr; };
  const errTxt = () => txt($('#gh-pick .gh-err'));
  let hoi = []; let traLoi = true; const conf0 = window.confirm; window.confirm = (m) => { hoi.push(String(m)); return traLoi; };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const me = await rpc('app_me');
    if (!me.perms.chot_ca) { out.push({ route: 'flow_gh_d4', title: 'bỏ qua (vai không nhận hàng)', errs: [] }); return; }
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const kt0 = me.perms.ke_toan; me.perms.ke_toan = true;
    const lines = [['Cam d4', 'Kg', 0.0855], ['Sữa d4', 'Hộp', 10], ['Quất d4', 'Kg', 0.5]].map(([name, unit, qty], i) => ({ code: 'D4' + i, name, unit, qty, price: 1000, amount: 0 }));
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXD4', ship_at: day + ' 08:15', total: 0, lines } });
    if (!kt0) delete me.perms.ke_toan;
    const inv = async () => ((await rpc('app_gh_inbox', { p_branch: null })).rows || []).find((r) => r.doc_no === 'PXD4');
    const nLine = async (name) => (await inv()).lines.filter((l) => l.name === name).length;
    const id = (await inv()).id;
    location.hash = '#/hang-hoa/nhan?nhan=' + id; await wait('#gh-shot'); await sleep(800);

    // ① số lẻ
    await shoot();
    let r = rowOf('Cam d4'); r.querySelector('.gh-c').click(); await sleep(200);
    const q = r.querySelector('.gh-q');
    check(q.value === '0,0855', `Phiếu 0,0855 Kg: ô điền sẵn đủ số lẻ "0,0855" (đang: "${q.value}")`);
    check(!q.classList.contains('gh-w') && $(`#gh-pick .gh-note[data-n="${r.dataset.l}"]`).hidden, 'Số điền sẵn coi là khớp phiếu: không tô cam, không bắt ghi chú');
    $('#gh-ps').click(); await sleep(2500);
    check(!$('#gh-pick .gh-pickc'), `Lưu được ảnh 1 (Cam) không cần ghi chú (${errTxt()})`);
    if (window.innerWidth <= 400) check(document.documentElement.scrollWidth <= window.innerWidth + 1, 'Không tràn ngang (sau ảnh 1)');

    // ② món đã chụp tick lại được ở ảnh sau
    await shoot();
    r = rowOf('Cam d4', '.gh-cov .gh-sel');
    check(!!r, 'Ảnh 2: có khung "Món đã chụp ảnh" chứa Cam (hàng chia nhiều chỗ thì tick lại)');
    if (r) {
      r.querySelector('.gh-c').click(); await sleep(200);
      check(r.querySelector('.gh-q').value === '0,0855', `Tick lại: ô là TỔNG số đã ghi (đang: "${r.querySelector('.gh-q').value}")`);
      $('#gh-ps').click(); await sleep(2500);
      const d = await inv(); const cam = d.lines.find((l) => l.name === 'Cam d4');
      check(!$('#gh-pick .gh-pickc') && d.photos.filter((p) => (p.lines || []).includes(cam.id)).length === 2 && (await nLine('Cam d4')) === 1, 'Cam có 2 ảnh, vẫn một dòng (không sinh món ngoài phiếu)');
    }

    // ③ món ngoài phiếu trùng tên món trên phiếu
    await shoot();
    await extra('sữa D4', null, '2');
    $('#gh-ps').click(); await sleep(1500);
    check(/đã có trong phiếu/.test(errTxt()) && (await nLine('Sữa d4')) === 1, `Thêm "sữa D4" ngoài phiếu (trùng món trên phiếu) → báo "đã có trong phiếu", không tạo dòng (${errTxt()})`);

    // ④ ĐVT
    all('#gh-pick .gh-nr').forEach((x) => x.remove());
    let nr = await extra('Món lạ d4', 'Kg0,5', '1');
    $('#gh-ps').click(); await sleep(1500);
    check(/ĐVT/.test(errTxt()) && (await nLine('Món lạ d4')) === 0, `ĐVT "Kg0,5" bị chặn (${errTxt()})`);
    all('#gh-pick .gh-nr').forEach((x) => x.remove());
    nr = await extra('quất d4', null, '0,3');
    check(nr.querySelector('.gh-nu').value === 'Kg' && nr.querySelector('.gh-nu').readOnly, `Tên trùng món kho từng giao ("quất d4") → ĐVT tự là "Kg", không sửa được (đang: "${nr.querySelector('.gh-nu').value}")`);
    $('#gh-pc').click(); await sleep(600);

    // ⑤ số gấp 10 lần phiếu
    await shoot();
    r = rowOf('Sữa d4'); r.querySelector('.gh-c').click(); await sleep(150); type(r.querySelector('.gh-q'), '1.000'); await sleep(150);
    type($(`#gh-pick .gh-note[data-n="${r.dataset.l}"] input`), 'kho giao thêm'); await sleep(150);
    hoi = []; traLoi = false; $('#gh-ps').click(); await sleep(1500);
    check(hoi.length === 1 && /1\.000|1000/.test(hoi[0]) && /10/.test(hoi[0]), `Ghi 1.000 Hộp khi phiếu 10 → hỏi lại (${hoi[0] || 'không hỏi'})`);
    check(!!$('#gh-pick .gh-pickc'), 'Bấm Không → chưa lưu, còn ở màn chọn món');
    hoi = []; traLoi = true; $('#gh-ps').click(); await sleep(2500);
    check(hoi.length === 1 && !$('#gh-pick .gh-pickc'), 'Bấm Có → lưu');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.message || e)); }
  window.confirm = conf0;
  out.push({ route: 'flow_gh_d4', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails, ok: seen });
};
