// Bước 141 + tệp 207: trang Theo dõi đọc nội quy (phần cam kết đã chuyển sang #/cam-ket — flow_ck207). role=kt | nvkt | chu ; role=nv (không có quyền).
export default async ({ visit, sleep, out }) => {
  const q = new URLSearchParams(location.search);
  const role = q.get('role') || 'kt';
  const assert = (c, m) => { if (!c) throw new Error(m); };
  const waitFor = async (c, m) => { for (let i = 0; i < 40; i++) { if (c()) return; await sleep(100); } throw new Error(m); };
  const fits = () => document.documentElement.scrollWidth <= innerWidth + 1;
  try {
    let root = await visit('#/theo-doi-noi-quy');
    if (role === 'nv') {
      assert(root.textContent.includes('Bạn không có quyền vào trang này'), 'Nhân viên vào được trang theo dõi.');
      out.push('ĐẠT nhân viên không vào được trang theo dõi');
      return;
    }
    // 29/11: trang theo dõi đã gộp vào trang Cam kết — đường cũ tự chuyển, phần đọc nội quy nằm ở mục "Chưa đọc đủ"
    await waitFor(() => location.hash.startsWith('#/cam-ket?loc=chua_doc') && !!document.querySelector('#ckq'), 'Đường cũ #/theo-doi-noi-quy chưa tự chuyển sang trang Cam kết (mục Chưa đọc đủ).');
    await sleep(300); root = document.getElementById('root');
    assert(root.querySelector('.ckq-seg a.on')?.dataset.loc === 'chua_doc' && root.querySelectorAll('.ckq-r').length > 0, 'Mục Chưa đọc đủ chưa có danh sách nhân viên.');
    assert([...root.querySelectorAll('.ckq-r')].every((c) => c.querySelector('.ckq-u')?.textContent.startsWith('Chưa đọc:') && c.querySelector('.ckq-prog')), 'Người chưa đọc đủ thiếu tiến trình / danh sách bài chưa đọc.');
    assert(root.querySelectorAll('#ckq-docs .pill').length > 0 && /chưa đọc · hạn|đủ/.test(root.querySelector('#ckq-docs').textContent), 'Thiếu dòng từng bài nội quy còn mấy người chưa đọc.');
    assert(!document.querySelector('a[href="#/theo-doi-noi-quy"]'), 'Menu còn mục Theo dõi đọc nội quy.');
    assert(fits(), 'Trang Cam kết (Chưa đọc đủ) tràn ngang.');
    location.hash = '#/theo-doi-noi-quy?loc=chua_ky';
    await waitFor(() => /^#\/cam-ket($|\?t)/.test(location.hash) || location.hash === '#/cam-ket', 'Đường cũ ?loc=chua_ky chưa tự chuyển sang trang Cam kết.');
    await waitFor(() => document.querySelector('.ckq-seg a.on')?.dataset.loc === 'chua_ky', 'Đường cũ ?loc=chua_ky chưa mở mục Chưa ký.');
    const search = document.querySelector('#ckq-q');
    search.value = 'khong-co-ai-ten-nay'; search.dispatchEvent(new Event('input'));
    assert([...document.querySelectorAll('.ckq-r')].every((c) => c.hidden), 'Ô tìm chưa lọc được.');
    out.push(`ĐẠT theo dõi đọc nội quy trong trang Cam kết (${role})`);
  } catch (e) { out.push('KIỂM TRA THẤT BẠI: ' + e.message); }
};
