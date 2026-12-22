// node cong_cu/hrm_chrome/test_worker.mjs — lượt "máy sửa HRM" của worker.js với Chrome giả: không mở trình duyệt, không gọi HRM / web thật.
// Kiểm thứ tự máy làm (rà soát cuối 16/12): mã máy (I3), kiểm "chưa gửi phiếu lương" trước khi sửa (I1), đếm lần thử trước khi thêm lịch (I4),
// chọn thông báo tải file theo giờ bấm Xuất (M4), xoá phiếu trước khi lập phiếu (M3), việc Chủ vừa huỷ thì bỏ qua.
import { vnClock } from './core.mjs';

const thatTimeout = globalThis.setTimeout;
globalThis.setTimeout = (f, ms, ...a) => thatTimeout(f, 0, ...a);   // mọi lần chờ của worker = 0
const tick = (n = 1) => new Promise((r) => thatTimeout(r, n));
const sao = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };

// ---- Chrome giả
const KHO = {}, THE = new Map(), nghe = {}, ev = (k) => ({ addListener: (f) => { nghe[k] = f; } });
let soThe = 1, NHAT = [], KB = {}, TAI = [], TIM = [], XOA = [];
globalThis.chrome = {
  storage: { local: { get: async (k) => ({ [k]: sao(KHO[k]) }), set: async (o) => { for (const [k, v] of Object.entries(o)) KHO[k] = sao(v); } } },
  action: { setBadgeText: async () => {} },
  alarms: { create: async () => {}, get: async () => null, onAlarm: ev('alarm') },
  runtime: { id: 'ext', getURL: (p) => 'chrome-extension://ext/' + p, getManifest: () => ({ version: '0.3.0' }), reload: () => {},
    onInstalled: ev('installed'), onStartup: ev('startup'), onMessage: ev('msg'), onMessageExternal: ev('ext') },
  tabs: {
    create: async ({ url }) => { const id = soThe++; THE.set(id, { id, url, status: 'complete' }); return { id }; },
    get: async (id) => ({ ...THE.get(id) }),
    update: async (id, p) => { if (p.url) THE.get(id).url = p.url; return { ...THE.get(id) }; },
    query: async () => [], remove: async (id) => { THE.delete(id); }, reload: async () => {},
  },
  downloads: {
    search: async (q) => { TIM.push(q); return sao(TAI); },
    removeFile: async (id) => { if (id === 99) throw Error('Download file already deleted'); XOA.push(id); },
  },
  windows: { create: async ({ url }) => ({ tabs: [await globalThis.chrome.tabs.create({ url })] }) },
  scripting: { executeScript: async ({ func, args }) => [{ result: sao(await (func.name === 'hrmPage' ? hrm(...args) : web(args[0]))) }] },
};
globalThis.fetch = async (u) => (String(u).includes('manifest.json') ? { json: async () => ({ version: '0.3.0' }) } : { ok: true, arrayBuffer: async () => new Uint8Array(5000).buffer });

// ---- web Milano giả (milano_page.js) và trang HRM giả (hrm_page.js): ghi lại mọi lệnh
const PHIEU = new Set(), NGAY = vnClock().day.replaceAll('-', '/');
function web(x) {
  const lenh = x.lenh ?? 'napLuong'; NHAT.push(['web', lenh, x]);
  switch (lenh) {
    case 'viecMay': return { kq: x.soLai ? { tu: null, lich: [], golich: [], phieu: [], xoaPhieu: [], thang: [], bao: [] } : sao(KB.V) };
    case 'batMay': return { kq: KB.bat ? KB.bat(x) : 1 };
    case 'ketMay': return { kq: { id: x.id } };
    case 'nkMay': return { kq: 1 };
    case 'choTinhLai': return { kq: { duoc: true, vi: '' } };
    case 'filePhieuMay': KB.sapLap = x.dong.map((r) => 'M' + r.id); return { kq: { base64: 'QUJD', n: x.dong.length, ids: x.dong.map((r) => r.id), ten: 'a.xlsx' } };
    case 'thayMay': return { kq: { thay: 0 } };
    case 'napLuong': return { trang: 'da_luu', n: 1 };
    default: return { pageError: 'Lệnh Milano lạ: ' + lenh };
  }
}
function hrm(lenh, a) {
  NHAT.push(['hrm', lenh, a]);
  switch (lenh) {
    case 'kiemgui': return KB.gui ? KB.gui(a) : { duoc: true, vi: '' };
    case 'lich': return KB.lich ? KB.lich(a) : { ok: true };
    case 'hanglich': return KB.hanglich ? KB.hanglich(a) : { hang: [], khac: [] };
    case 'gio': return KB.gio ? KB.gio(a) : { ok: true };
    case 'timphieu': return { co: Object.fromEntries(a.ma.map((m) => [m, PHIEU.has(m) ? 1 : 0])) };
    case 'nhanvien': return { nv: Object.fromEntries(a.ma.map((m) => [m, { ma: m, email: m + '@vi.du', ten: 'NV ' + m }])) };
    case 'phieu': for (const m of KB.sapLap || []) PHIEU.add(m); return { ok: true };
    case 'xoaphieu': PHIEU.delete(a.maSo); return { xoa: 1 };
    case 'tinhlai': return { bam: true, vi: '' };
    case 'cho_tinh': return { xong: true };
    case 'xuat': return { goc: 0, sau: '2026-12-16 08:30' };
    case 'cho': return { xong: true, moi: true };
    case 'url': return { url: `https://cdn-hrm.ipos.vn/1y/private/export/${NGAY}/abcdefghijklmnop.xlsx` };
    default: return { pageError: 'Lệnh HRM lạ: ' + lenh };
  }
}

await import('./worker.js');
// Một lượt máy (như anh bấm "Chạy máy sửa HRM" ở cửa sổ tiện ích) → trạng thái cuối.
async function luot(V, o = {}) {
  NHAT = []; KB = { V, ...o };
  if (KHO.state) delete KHO.state.runMay;
  await new Promise((r) => nghe.msg({ type: 'runMay' }, { id: 'ext' }, r));
  for (let i = 0; i < 5000; i++) { const st = KHO.state?.runMay?.status; if (st === 'success' || st === 'error') break; await tick(); }
  await tick(20);   // worker nhả cờ đang chạy
  return KHO.state?.runMay || {};
}
const vi = (lenh, nguon = 'hrm') => NHAT.findIndex((x) => x[0] === nguon && x[1] === lenh);
const goi = (lenh, nguon = 'hrm') => NHAT.filter((x) => x[0] === nguon && x[1] === lenh).map((x) => x[2]);
const SUA = ['lich', 'xoaphieu', 'timphieu', 'nhanvien', 'phieu'];

const CS = 'Milano coffee LHP';
const V1 = { tu: '2026-12-07', thang: ['2026-12'], bao: [],
  lich: [{ id: 11, them: true, cs: CS, tu: '2026-12-07', ngay: '2026-12-09', ca: 'Ca tối', caGio: '17:30 - 23:00', ma: '145', ten: '' }],
  phieu: [{ loai: 'cong', trang: 'plus', loaiPhieu: 'Phiếu cộng tiền khác', cs: CS, ten: 'a.xlsx', n: 1, ids: [12],
    dong: [{ id: 12, loai: 'cong', cs: 'LHP', ma: '107', ten: '', d: '2026-12-08', tien: 1000, gc: 'x2' }] }],
  xoaPhieu: [{ id: 13, trang: 'minus', maSo: 'M13', ngay: '2026-12-08', ma: '142', cs: CS }] };

// A. lượt bình thường
PHIEU.add('M13');
{ const r = await luot(V1), may = goi('viecMay', 'web')[0]?.may;
  ok(r.status === 'success', `W0. lượt chạy xong (thấy ${r.status}: ${r.message})`);
  ok(/^[0-9a-f-]{36}$/.test(may || '') && KHO.state?.mayId === may && [...goi('viecMay', 'web'), ...goi('batMay', 'web'), ...goi('ketMay', 'web')].every((x) => x.may === may),
    'W1. (I3) tiện ích có mã máy riêng, lưu lại, gửi kèm mọi lần hỏi việc / bắt đầu / báo kết quả');
  ok(vi('batMay', 'web') >= 0 && vi('batMay', 'web') < vi('lich') && goi('batMay', 'web')[0]?.id === 11, 'W2. (I4) báo web "bắt đầu thêm lịch" (đếm lần thử) TRƯỚC khi bấm trên HRM');
  const dau = Math.min(...SUA.map((l) => vi(l)).filter((i) => i >= 0));
  ok(goi('kiemgui').length === 1 && goi('kiemgui')[0]?.nhan === 'Tháng 12 năm 2026' && vi('kiemgui') >= 0 && vi('kiemgui') < dau, 'W3. (I1) kiểm "chưa gửi phiếu lương" của tháng TRƯỚC mọi bước sửa trên HRM');
  ok(goi('url')[0]?.sau === '2026-12-16 08:30', 'W4. (M4) lấy file theo thông báo có giờ từ lúc bấm Xuất (gửi giờ bấm cho lệnh url)');
  ok(vi('lich') < vi('xoaphieu') && vi('xoaphieu') < vi('phieu'), 'W5. (M3) thứ tự: lịch → xoá phiếu → lập phiếu');
  ok(!PHIEU.has('M13') && PHIEU.has('M12') && goi('ketMay', 'web').map((x) => `${x.id}:${x.ok}`).sort().join() === '11:true,12:true,13:true', 'W5b. ba việc báo xong'); }
{ const may0 = KHO.state?.mayId; await luot(V1);
  ok(!!may0 && goi('viecMay', 'web')[0]?.may === may0, 'W6. (I3) lượt sau dùng lại đúng mã máy'); }

// B. HRM đã gửi phiếu lương tháng → máy không sửa gì, báo rõ
{ PHIEU.add('M13'); const r = await luot(V1, { gui: () => ({ duoc: false, vi: 'HRM có 2 dòng "Đã gửi phiếu lương" — máy không sửa lịch / phiếu.' }) });
  ok(r.status === 'error' && /Tháng 12\/2026: HRM có 2 dòng "Đã gửi phiếu lương"/.test(r.message || '') && SUA.every((l) => vi(l) < 0) && !goi('batMay', 'web').length && !goi('ketMay', 'web').length
    && PHIEU.has('M13'), `W7. (I1) HRM đã gửi phiếu lương: không bấm gì trên HRM, không đổi sổ, lượt báo lỗi (thấy: ${r.message})`); }

// C. Chủ vừa huỷ việc thêm lịch (batMay trả 0) → bỏ qua việc đó, làm tiếp việc khác
{ const r = await luot(V1, { bat: () => 0 });
  ok(r.status === 'success' && vi('lich') < 0 && !goi('ketMay', 'web').some((x) => x.id === 11) && goi('ketMay', 'web').some((x) => x.id === 13 && x.ok),
    `W8. việc Chủ vừa huỷ: không bấm, không báo kết quả; việc khác vẫn làm (thấy ${r.status}: ${r.message})`);
  ok(/huỷ/.test(r.message || ''), `W8b. lượt ghi có việc anh huỷ giữa lượt (thấy: ${r.message})`); }

// D. máy khác đang giữ lượt → không làm, không báo lỗi
{ const r = await luot({ tu: null, lich: [], phieu: [], xoaPhieu: [], thang: [], bao: ['Máy khác đang sửa HRM (hỏi việc lần cuối 08:15 16/12) — máy này không làm.'] });
  ok(r.status === 'success' && /Máy khác đang sửa HRM/.test(r.message || '') && !NHAT.some((x) => x[0] === 'hrm') && !goi('nkMay', 'web').length, 'W9. (I3) máy khác giữ lượt: không mở HRM, không ghi lỗi'); }

// E. bù giờ quên chấm công (0.3.0): báo web bắt đầu (đếm lần thử) TRƯỚC khi bấm; HRM đã có đúng giờ → "có sẵn"; Chủ vừa huỷ → bỏ qua
const VG = { ...V1, lich: [...V1.lich], xoaPhieu: [...V1.xoaPhieu], phieu: [...V1.phieu],
  gio: [{ id: 21, cs: CS, ngay: '2026-12-10', ma: '901', ten: '', ben: 'ra', gio: '12:35', cu: '06:55', caHrm: 'Ca Sáng', maSo: 'M21' }] };
{ PHIEU.add('M13'); PHIEU.delete('M12'); const r = await luot(VG), g = goi('gio')[0];
  ok(r.status === 'success' && !!g && g.ma === '901' && g.ben === 'ra' && g.gio === '12:35' && g.cu === '06:55' && g.caHrm === 'Ca Sáng' && g.ly === 'Bù giờ ra theo phiếu ca web · M21',
    `W10. lượt có việc bù giờ: bấm lệnh gio trên Bảng chấm công với đủ giờ / ca / lý do (thấy ${r.status}: ${r.message})`);
  ok(goi('batMay', 'web').some((x) => x.id === 21) && NHAT.findIndex((x) => x[0] === 'web' && x[1] === 'batMay' && x[2].id === 21) < vi('gio'), 'W11. (I4) báo web "bắt đầu bù giờ" TRƯỚC khi bấm trên HRM');
  ok(vi('kiemgui') < vi('lich') && vi('lich') < vi('xoaphieu') && vi('xoaphieu') < vi('phieu') && vi('phieu') < vi('gio') && vi('gio') < vi('tinhlai'),
    'W12. (rà soát cuối I2) thứ tự: kiểm chưa gửi phiếu → lịch → xoá / lập phiếu → bù giờ (sau cùng) → Tính lại lương');
  ok(goi('ketMay', 'web').some((x) => x.id === 21 && x.ok === true && x.loi === null), 'W13. bù giờ xong → báo web việc 21 xong'); }
{ const r = await luot({ ...VG, lich: [], phieu: [], xoaPhieu: [] }, { gio: () => ({ da_co: true }) });
  ok(r.status === 'success' && goi('ketMay', 'web').some((x) => x.id === 21 && x.ok === true && x.loi === 'co_san'), `W14. HRM đã có đúng giờ (lượt trước lưu rồi đứt) → báo "có sẵn", không sửa lại (thấy ${r.status}: ${r.message})`); }
{ const r = await luot({ ...VG, lich: [], phieu: [], xoaPhieu: [] }, { bat: () => 0 });
  ok(r.status === 'success' && vi('gio') < 0 && !goi('ketMay', 'web').some((x) => x.id === 21), `W15. Chủ vừa huỷ việc bù giờ: không bấm, không báo kết quả (thấy ${r.status}: ${r.message})`); }
{ const r = await luot({ ...VG, lich: [], phieu: [], xoaPhieu: [] }, { gio: () => ({ pageError: 'Không thấy ô quên chấm ra 06:55 ngày 10/12 của mã 901.' }) });
  ok(r.status === 'error' && goi('ketMay', 'web').some((x) => x.id === 21 && x.ok === false && /Không thấy ô quên chấm ra/.test(x.loi || '')) && vi('tinhlai') < 0,
    `W16. HRM báo lỗi khi bù giờ: việc ghi lỗi, dừng lượt, không Tính lại lương (thấy ${r.status}: ${r.message})`); }
{ PHIEU.add('M13'); PHIEU.delete('M12'); const r = await luot(VG, { gio: () => ({ pageError: 'Không thấy ô quên chấm ra 06:55 ngày 10/12 của mã 901.' }) });
  ok(r.status === 'error' && vi('phieu') >= 0 && vi('phieu') < vi('gio') && goi('ketMay', 'web').some((x) => x.id === 12 && x.ok === true)
    && goi('ketMay', 'web').some((x) => x.id === 21 && x.ok === false) && vi('tinhlai') < 0,
    `W16b. (rà soát cuối I2) bù giờ lỗi không chặn phiếu tiền: phiếu x2 / trừ của tuần đã lập trước đó (thấy ${r.status}: ${r.message})`); }

// F. phần 4 (0.4.0, anh Tiến chốt 17/12): gỡ lịch HRM để HRM bỏ phạt 200.000đ ca web không phạt
const H3 = [{ ca: 'Ca Sáng', caGio: '06:45 - 12:30' }, { ca: 'Ca Chiều', caGio: '12:30 - 17:30' }, { ca: 'Ca tối', caGio: '17:30 - 23:00' }];
const GO1 = { id: 41, them: false, lam: true, cs: CS, tu: '2026-12-07', ngay: '2026-12-09', ca: 'Ca tối', caGio: '17:30 - 23:00', ma: '145', ten: '' };
const GQ1 = { id: 51, them: false, lam: true, cs: CS, tu: '2026-12-07', ngay: '2026-12-10', ma: '146', ten: '', hang: null };
const VGo = { tu: '2026-12-07', thang: ['2026-12'], bao: [], lich: [GO1], golich: [GQ1], phieu: [], xoaPhieu: [{ id: 13, trang: 'minus', maSo: 'M13', ngay: '2026-12-08', ma: '142', cs: CS }] };
const ketCua = (id) => goi('ketMay', 'web').filter((x) => x.id === id);
const lichCua = (ma) => goi('lich').filter((x) => x.ma === ma);
{ PHIEU.add('M13'); const r = await luot(VGo, { hanglich: () => ({ hang: H3, khac: [] }), lich: (a) => (a.ma === '146' && a.ca === 'Ca Chiều' ? { khong_co: true } : { ok: true }) });
  const viec = goi('viecMay', 'web'), batGq = NHAT.findIndex((x) => x[0] === 'web' && x[1] === 'batMay' && x[2].id === 51);
  ok(r.status === 'success' && viec.length === 2 && viec.every((x) => x.go === true), `W17. hỏi việc với go: true — tiện ích 0.4.0 làm được việc gỡ lịch (thấy ${r.status}: ${r.message})`);
  ok(goi('batMay', 'web').some((x) => x.id === 41) && NHAT.findIndex((x) => x[0] === 'web' && x[1] === 'batMay' && x[2].id === 41) < vi('lich'), 'W18. gỡ lịch là việc mới: báo web bắt đầu (đếm lần thử) TRƯỚC khi bấm');
  ok(lichCua('145').length === 1 && lichCua('145')[0].them === false && lichCua('145')[0].ca === 'Ca tối' && ketCua(41).length === 1 && ketCua(41)[0].ok === true && ketCua(41)[0].loi === null,
    'W18b. gỡ lịch ca tối mã 145 → báo web xong');
  const hl = goi('hanglich');
  ok(batGq >= 0 && batGq < vi('hanglich') && hl.length === 1 && hl[0].cs === CS && hl[0].ngay === '2026-12-10', 'W19. đổi quán: báo web bắt đầu rồi mới đọc các hàng ca của Lịch làm việc chi nhánh ngày đó');
  ok(JSON.stringify(lichCua('146').map((x) => [x.ca, x.caGio, x.them, x.cs, x.ngay])) === JSON.stringify(H3.map((h) => [h.ca, h.caGio, false, CS, '2026-12-10'])),
    'W19b. đổi quán: bỏ tích mã 146 ở MỌI hàng ca của chi nhánh ngày đó');
  ok(ketCua(51).length === 1 && ketCua(51)[0].ok === true && ketCua(51)[0].loi === null && JSON.stringify(ketCua(51)[0].hang) === JSON.stringify([H3[0], H3[2]]),
    `W19c. báo web đúng các hàng đã gỡ (để Hoàn lại thêm lại đúng) (thấy ${JSON.stringify(ketCua(51)[0]?.hang)})`);
  ok(NHAT.findIndex((x) => x[0] === 'hrm' && x[1] === 'lich' && x[2].ma === '145') < vi('hanglich') && vi('hanglich') < vi('xoaphieu'), 'W19d. thứ tự: lịch → gỡ mọi lịch (đổi quán) → xoá phiếu');
  ok(!ketCua(41)[0]?.hang && !('hang' in (ketCua(13)[0] || {})), 'W19e. việc khác báo web như cũ (không kèm hàng)'); }
{ const r = await luot({ ...VGo, golich: [], xoaPhieu: [] }, { lich: () => ({ khong_co: true }) });
  ok(r.status === 'success' && ketCua(41)[0]?.ok === true && ketCua(41)[0]?.loi === 'co_san', `W20. HRM không có lịch ca này → báo "có sẵn" (máy không gỡ gì) (thấy ${JSON.stringify(ketCua(41)[0])})`); }
{ const r = await luot({ ...VGo, lich: [], xoaPhieu: [] }, { hanglich: () => ({ hang: H3, khac: [] }), lich: () => ({ khong_co: true }) });
  ok(r.status === 'success' && ketCua(51)[0]?.ok === true && ketCua(51)[0]?.loi === 'co_san', `W21. đổi quán mà HRM không còn lịch nào của người này → báo "có sẵn" (thấy ${JSON.stringify(ketCua(51)[0])})`); }
{ const r = await luot({ ...VGo, lich: [], xoaPhieu: [] }, { hanglich: () => ({ hang: H3, khac: ['Ca linh hoạt'] }) });
  ok(r.status === 'error' && lichCua('146').length === 0 && ketCua(51)[0]?.ok === false && /Ca linh hoạt/.test(ketCua(51)[0]?.loi || '') && vi('tinhlai') < 0,
    `W22. Lịch làm việc có hàng ca không đọc được giờ → không gỡ gì, việc ghi lỗi, dừng lượt (thấy ${r.status}: ${ketCua(51)[0]?.loi})`); }
{ const r = await luot({ ...VGo, lich: [], xoaPhieu: [] }, { hanglich: () => ({ hang: H3, khac: [] }), lich: (a) => (a.ca === 'Ca Chiều' ? { pageError: 'Mã 146 đã chấm công ca này trên HRM — không gỡ được.' } : { ok: true }) });
  ok(r.status === 'error' && ketCua(51)[0]?.ok === false && /đã chấm công/.test(ketCua(51)[0]?.loi || '') && JSON.stringify(ketCua(51)[0]?.hang) === JSON.stringify([H3[0]]) && vi('tinhlai') < 0,
    `W23. lỗi giữa chừng → việc ghi lỗi kèm các hàng ĐÃ gỡ (để Hoàn lại / lượt sau biết), dừng lượt (thấy ${JSON.stringify(ketCua(51)[0])})`); }
{ const r = await luot({ ...VGo, lich: [{ ...GO1, id: 42, them: true, lam: false }], golich: [{ ...GQ1, id: 52, them: true, lam: false, hang: [H3[0], H3[2]] }], xoaPhieu: [] },
    { lich: (a) => (a.ca === 'Ca Sáng' && a.ma === '146' ? { da_co: true } : { ok: true }) });
  ok(r.status === 'success' && !goi('batMay', 'web').some((x) => x.id === 42 || x.id === 52), `W24. Hoàn lại (thêm lại lịch đã gỡ): không đếm lần thử (thấy ${r.status}: ${r.message})`);
  ok(vi('hanglich') < 0 && JSON.stringify(lichCua('146').map((x) => [x.ca, x.them])) === JSON.stringify([['Ca Sáng', true], ['Ca tối', true]]), 'W24b. Hoàn lại đổi quán: thêm lại đúng các hàng đã gỡ, không đọc lại hàng ca');
  ok(ketCua(42)[0]?.ok === true && ketCua(42)[0]?.loi === null && ketCua(52)[0]?.ok === true && JSON.stringify(ketCua(52)[0]?.hang) === JSON.stringify([H3[2]]),
    `W24c. Hoàn lại xong → báo web (hàng đã có sẵn thì không tính là thêm) (thấy ${JSON.stringify(ketCua(52)[0])})`); }
{ const r = await luot({ ...VGo, xoaPhieu: [] }, { bat: () => 0, hanglich: () => ({ hang: H3, khac: [] }) });
  ok(r.status === 'success' && vi('lich') < 0 && vi('hanglich') < 0 && !ketCua(41).length && !ketCua(51).length, `W25. Chủ vừa huỷ việc gỡ lịch: không bấm, không báo kết quả (thấy ${r.status}: ${r.message})`); }

// G. 0.5.0 (Chốt lương theo ngày, phần việc 7 — kế hoạch W1): không có việc sửa mà web có tháng cần lấy lại số liệu (anh bấm Kiểm tra) → lấy file tháng đó đúng một lần
{ const r = await luot({ tu: null, lich: [], golich: [], gio: [], phieu: [], xoaPhieu: [], thang: [], bao: [], layLai: ['2026-12'] });
  const lay = goi('nkMay', 'web').filter((x) => x.loai === 'lay_file');
  ok(r.status === 'success' && r.message === 'Đã lấy lại số liệu HRM để Kiểm tra.', `W26. lấy lại số liệu xong → "Đã lấy lại số liệu HRM để Kiểm tra." (thấy ${r.status}: ${r.message})`);
  ok(goi('xuat').length === 1 && lay.length === 1 && lay[0].thang === '2026-12' && goi('thayMay', 'web').length === 1 && goi('thayMay', 'web')[0].month === '2026-12',
    `W26b. đúng một lượt lấy file tháng 12/2026 (Xuất → lưu → nhật ký lay_file → thayMay) (thấy xuat ${goi('xuat').length}, lay_file ${lay.length})`);
  ok(SUA.every((l) => vi(l) < 0) && !goi('batMay', 'web').length && !goi('ketMay', 'web').length && vi('kiemgui') < 0, 'W26c. lấy lại số liệu: không sửa gì trên HRM, không báo việc nào'); }
{ const r = await luot({ tu: null, lich: [], golich: [], gio: [], phieu: [], xoaPhieu: [], thang: [], bao: [], layLai: [] });
  ok(r.status === 'success' && goi('xuat').length === 0 && !NHAT.some((x) => x[0] === 'hrm'), `W27. không việc, không tháng cần lấy lại → không mở HRM (thấy ${r.status}: ${r.message})`); }
// H. 0.6.0 (anh Tiến chốt 22/12): bù CẢ CA thiếu chấm công — chưa biết hộp HRM của ô chưa có công, nên MẶC ĐỊNH chạy thử (dừng trước Lưu):
// việc ghi lỗi "Chế độ thử bù cả ca…" kèm mô tả máy thấy; anh bật "Cho máy bù cả ca thật" ở cửa sổ tiện ích rồi bấm Thử lại → máy lưu thật
const GCA = { id: 61, cs: CS, ngay: '2026-12-01', ma: '901', ten: '', ben: 'ca', vao: '12:30', ra: '17:30', phat: false, caHrm: 'Ca Chiều', tg: '12:30 - 17:30', maSo: 'M61' };
const VCa = { tu: '2026-12-01', thang: ['2026-12'], bao: [], lich: [], golich: [], phieu: [], xoaPhieu: [],
  gio: [{ id: 21, cs: CS, ngay: '2026-12-01', ma: '902', ten: '', ben: 'ra', gio: '12:35', cu: '06:55', caHrm: 'Ca Sáng', maSo: 'M21' }, GCA] };
const thuCa = (a) => (a.thu ? { thu: true, vi: 'Ô 01/12 mã 901: Thông tin công Ca Chiều, nút "Sửa công", hộp "Sửa công ngày 01/12/2026" — đã điền 12:30 – 17:30, không phạt' } : { ok: true });
{ KHO.state = { ...(KHO.state || {}), buCa: false };
  const r = await luot(VCa, { gio: thuCa }), g = goi('gio'), ca = g.find((x) => x.ben === 'ca'), ra = g.find((x) => x.ben === 'ra');
  ok(goi('viecMay', 'web').length >= 1 && goi('viecMay', 'web').every((x) => x.ca === true), 'W28. hỏi việc với ca: true — tiện ích 0.6.0 làm được việc bù cả ca');
  ok(!!ca && ca.thu === true && ca.vao === '12:30' && ca.ra === '17:30' && ca.phat === false && ca.caHrm === 'Ca Chiều' && ca.ly === 'Bù cả ca theo phiếu ca web — anh Tiến chọn · M61',
    `W29. chưa bật "bù cả ca thật" → lệnh gio mang thu: true, đủ giờ vào – ra / ca / lý do (thấy ${JSON.stringify(ca)})`);
  ok(!!ra && !('thu' in ra), 'W29b. bù giờ một bên (ra / vào) KHÔNG bao giờ mang thu — vẫn lưu thật như cũ');
  ok(goi('batMay', 'web').some((x) => x.id === 61) && NHAT.findIndex((x) => x[0] === 'web' && x[1] === 'batMay' && x[2].id === 61) < NHAT.findIndex((x) => x[0] === 'hrm' && x[1] === 'gio' && x[2].ben === 'ca'),
    'W30. bù cả ca là việc mới: báo web bắt đầu (đếm lần thử) TRƯỚC khi bấm');
  const k = goi('ketMay', 'web').find((x) => x.id === 61);
  ok(r.status === 'error' && k?.ok === false && /^Chế độ thử bù cả ca \(chưa lưu gì trên HRM\): Ô 01\/12 mã 901: .*Sửa công ngày.* — đúng thì bật "Cho máy bù cả ca thật" ở cửa sổ tiện ích rồi bấm Thử lại\.$/.test(k?.loi || ''),
    `W31. chạy thử → việc ghi lỗi kèm mô tả máy thấy + cách bật lưu thật (thấy ${r.status}: ${k?.loi})`);
  ok(goi('ketMay', 'web').some((x) => x.id === 21 && x.ok === true) && vi('tinhlai') < 0, 'W31b. việc bù giờ trước đó vẫn xong; lượt dừng, không Tính lại lương'); }
{ await new Promise((r) => nghe.msg({ type: 'buCa', value: true }, { id: 'ext' }, r));
  ok(KHO.state?.buCa === true, `W32. cửa sổ tiện ích bật "Cho máy bù cả ca thật" → lưu cài đặt (thấy ${KHO.state?.buCa})`);
  const r = await luot({ ...VCa, gio: [GCA] }, { gio: thuCa }), ca = goi('gio')[0], k = goi('ketMay', 'web').find((x) => x.id === 61);
  ok(r.status === 'success' && !!ca && !('thu' in ca) && k?.ok === true && k?.loi === null, `W33. đã bật → máy lưu thật, báo web xong (thấy ${r.status}: ${r.message}; ${JSON.stringify(ca)})`); }
{ const r = await luot({ ...VCa, gio: [{ ...GCA, phat: true }] }, { gio: () => ({ da_co: true }) }), ca = goi('gio')[0], k = goi('ketMay', 'web').find((x) => x.id === 61);
  ok(r.status === 'success' && ca?.phat === true && k?.ok === true && k?.loi === 'co_san', `W34. HRM đã có đúng ca → báo "có sẵn" (thấy ${JSON.stringify(k)})`); }
{ await new Promise((r) => nghe.msg({ type: 'buCa', value: false }, { id: 'ext' }, r));
  ok(KHO.state?.buCa === false, 'W35. tắt lại "bù cả ca thật" → lần sau lại chạy thử');
  await luot({ ...VCa, gio: [GCA] }, { gio: thuCa });
  ok(goi('gio')[0]?.thu === true, 'W35b. đã tắt → lệnh gio lại mang thu: true'); }

// Dọn file tải tay (22/12): đồng hồ 15 phút gọi dọn, tự chạy / máy đang tắt cũng dọn
{ const cu = new Date(Date.now() - 25 * 3600000).toISOString(), moi = new Date(Date.now() - 3600000).toISOString(), DL = '/Users/a/Downloads/';
  TAI = [
    { id: 1, state: 'complete', exists: true, url: 'https://cdn-hrm.ipos.vn/a.xlsx', filename: DL + 'a.xlsx', startTime: cu, endTime: cu },
    { id: 2, state: 'complete', exists: true, url: 'blob:https://ivt.ipos.vn/u', filename: DL + 'Danh sách hàng hoá.xlsx', startTime: cu, endTime: cu },
    { id: 3, state: 'complete', exists: true, url: 'https://cdn-hrm.ipos.vn/b.xlsx', filename: DL + 'b.xlsx', startTime: moi, endTime: moi },
    { id: 4, state: 'complete', exists: true, url: 'https://example.com/c.pdf', filename: DL + 'c.pdf', startTime: cu, endTime: cu },
    { id: 99, state: 'complete', exists: true, url: 'blob:https://fabi.ipos.vn/u', filename: DL + 'ca.xlsx', startTime: cu, endTime: cu },
  ];
  KHO.state = { ...(KHO.state || {}), enabled: false, may: false }; delete KHO.donFile; TIM = []; XOA = []; NHAT = [];
  nghe.alarm({ name: 'hrm-clock' });
  for (let i = 0; i < 200 && !KHO.donFile; i++) await tick();
  ok(TIM.length === 1 && TIM[0].state === 'complete' && TIM[0].exists === true && TIM[0].limit === 0 && Date.parse(TIM[0].startedBefore) <= Date.now() - 86400000 + 5000,
    `D1. hỏi Chrome đúng: file tải xong, còn trên máy, bắt đầu trước 1 ngày (thấy ${JSON.stringify(TIM[0])})`);
  ok(JSON.stringify(XOA) === '[1,2]', `D2. chỉ xoá file HRM / IVT quá 1 ngày; file mới, file nguồn khác giữ; file đã mất thì bỏ qua (thấy ${JSON.stringify(XOA)})`);
  ok(KHO.donFile?.n === 2 && KHO.donFile?.tong === 2, `D3. ghi số file đã dọn cho cửa sổ tiện ích (thấy ${JSON.stringify(KHO.donFile)})`);
  ok(!NHAT.length, 'D4. tự chạy tắt thì đồng hồ chỉ dọn file, không mở HRM / web');
  TAI = []; nghe.alarm({ name: 'khac' }); await tick(20);
  ok(TIM.length === 1, 'D5. hẹn giờ khác tên → không dọn'); }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `worker.js: ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
