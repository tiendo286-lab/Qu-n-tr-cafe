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
    assert(root.querySelector('#nqf') && root.querySelectorAll('.nqf-r').length > 0, 'Trang theo dõi chưa có danh sách nhân viên.');
    assert(fits(), 'Trang theo dõi tràn ngang.');
    assert(!root.querySelector('.nqf-ck') && !root.querySelector('.ck-ph'), 'Trang theo dõi còn phần cam kết (đã chuyển sang trang Cam kết).');
    assert(/Theo dõi đọc nội quy/.test(root.querySelector('h1')?.textContent || ''), 'Tên trang chưa đổi thành Theo dõi đọc nội quy.');
    location.hash = '#/theo-doi-noi-quy?loc=chua_ky';
    await waitFor(() => location.hash.startsWith('#/cam-ket') && !!document.querySelector('#ckq'), 'Đường cũ ?loc=chua_ky chưa tự chuyển sang trang Cam kết.');
    root = await visit('#/theo-doi-noi-quy?loc=chua_doc');
    assert(root.querySelector('.nqf-u')?.textContent.startsWith('Chưa đọc:'), 'Thiếu danh sách bài chưa đọc.');
    const search = root.querySelector('#nqf-q');
    search.value = 'khong-co-ai-ten-nay'; search.dispatchEvent(new Event('input'));
    assert([...root.querySelectorAll('.nqf-r')].every((c) => c.hidden), 'Ô tìm chưa lọc được.');
    assert(fits(), 'Trang theo dõi tràn ngang (lọc).');
    out.push(`ĐẠT trang theo dõi đọc nội quy (${role})`);
  } catch (e) { out.push('KIỂM TRA THẤT BẠI: ' + e.message); }
};
