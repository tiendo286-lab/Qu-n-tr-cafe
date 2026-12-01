Thư viện ngoài, để trong kho cho web không phụ thuộc máy chủ khác (a9.12, a9b.13). Lấy nguyên gói từ npm, đã so sha512 với npm registry (02/12/2026); không sửa nội dung.

| Thư viện | Gói npm | Giấy phép | sha512 của gói (npm registry) |
|---|---|---|---|
| @supabase/supabase-js 2.45.4 | https://registry.npmjs.org/@supabase/supabase-js/-/supabase-js-2.45.4.tgz | MIT | `sha512-E5p8/zOLaQ3a462MZnmnz03CrduA5ySH9hZyL03Y+QZLIOO4/Gs8Rdy4ZCKDHsN7x0xdanVEWWFN3pJFQr9/hg==` |
| jszip 3.10.1 | https://registry.npmjs.org/jszip/-/jszip-3.10.1.tgz | (MIT OR GPL-3.0-or-later) | `sha512-xXDvecyTpGLrqFrvkrUSoxxfJI5AH7U8zxxtVclpsUtMCq4JQ290LY8AW5c7Ggnr/Y/oK+bQMbqK2qmtk3pN4g==` |
| sql.js 1.10.3 | https://registry.npmjs.org/sql.js/-/sql.js-1.10.3.tgz | MIT | `sha512-H46aWtQkdyjZwFQgraUruy5h/DyJBbAK3EA/WEMqiqF6PGPfKBSKBj/er3dVyYqVIoYfRf5TFM/loEjtQIrqJg==` |
| xlsx 0.18.5 | https://registry.npmjs.org/xlsx/-/xlsx-0.18.5.tgz | Apache-2.0 | `sha512-dmg3LCjBPHZnQp5/F/+nnTa+miPJxUXB6vtk42YjBBKayDNagxGEeIdWApkYPOf3Z3pm3k62Knjzp7lMeTEtFQ==` |

Tệp từng thư viện kèm `LICENSE.txt`. `SHA256.txt` là dấu của từng tệp — `kiem_tra/so_ban.py` so lại mỗi lần phát hành. Đổi bản thư viện thì đổi tên thư mục (số bản nằm trong đường dẫn).
