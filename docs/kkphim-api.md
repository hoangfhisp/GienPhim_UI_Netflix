# KKPhim API Documentation

> **Base URL:** `https://phimapi.com`  
> **Source Doc:** `https://kkphim1.com/api-document`  
> **CDN Images:** `https://phimimg.com/{path}` (classic endpoints may return full URLs or `pathImage`: `https://phimapi.com/uploads/movies/`)  
> **Format:** JSON · **Encoding:** UTF-8 · **Method:** GET only

> [!IMPORTANT]
> **Thông báo cập nhật tên miền phát video:**
> - **Video V7 (06/12/2026):** Tên miền video V7 đã đổi từ `v7.kkphimplayer7.com` sang `v7.kkphimplayer261206.com`. Thay tên miền trong liên kết M3U8 và URL video bên trong tham số `url` của liên kết nhúng; giữ nguyên giao thức, đường dẫn, các tham số khác và không đổi tên miền `player.phimapi.com`.
> - **HLS:** KKPhim và PhimAPI đã chuyển tên miền HLS sang `a.kvp1202.com`. Nếu lưu dữ liệu cũ, hãy làm mới chi tiết phim từ PhimAPI để nhận liên kết HLS và liên kết nhúng mới.

---

## Common Filter & Sort Parameters

Áp dụng cho các endpoint danh sách & tìm kiếm v1 (`/v1/api/danh-sach`, `/v1/api/danh-sach/{type}`, `/v1/api/the-loai/{slug}`, `/v1/api/quoc-gia/{slug}`, `/v1/api/nam/{year}`, `/v1/api/tim-kiem`):

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | integer | `1` | Trang hiện tại |
| `limit` | integer | `10` (search) | Số phim mỗi trang (áp dụng ở tìm kiếm; tối đa `64`) |
| `category` | slug | – | Lọc theo thể loại (vd: `hanh-dong`) |
| `country` | slug | – | Lọc theo quốc gia (vd: `han-quoc`) |
| `year` | number | – | Năm phát hành (vd: `2024`) hoặc theo dải (vd: `2014,2024`) |
| `sort_field` | string | `modified.time` | Trường sắp xếp (`modified.time`, `_id`, `year`) |
| `sort_type` | string | `desc` | Hướng sắp xếp (`desc`, `asc`) |
| `sort_lang` | string | – | Ngôn ngữ (`vietsub`, `thuyet-minh`, `long-tieng`) |

---

## Endpoints

### 1. Phim mới cập nhật (Classic)
```
GET /danh-sach/phim-moi-cap-nhat
```
Danh sách phim mới nhất theo định dạng cổ điển. Có 2 biến thể chi tiết hơn: thêm hậu tố `-v2` và `-v3` (`/danh-sach/phim-moi-cap-nhat-v2`, `/danh-sach/phim-moi-cap-nhat-v3`) để bổ sung trường và ảnh IMDB/TMDB đầy đủ.

**Query Parameters:**

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `page` | No | integer | Trang hiện tại (mặc định `1`) |

**Response:**
```json
{
  "status": true,
  "items": [
    {
      "_id": "…",
      "name": "…",
      "slug": "…",
      "origin_name": "…",
      "thumb_url": "…",
      "poster_url": "…",
      "year": 2024,
      "modified": { "time": "…" }
    }
  ],
  "pathImage": "https://phimapi.com/uploads/movies/",
  "pagination": {
    "totalItems": 100,
    "totalItemsPerPage": 24,
    "currentPage": 1,
    "totalPages": 5
  }
}
```

---

### 2. Trang chủ (Home Page)
```
GET /v1/api/home
```
Lấy danh sách phim hiển thị ở trang chủ KKPhim (những phim được cập nhật hôm nay).

**Query Parameters:**

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `page` | No | integer | Trang hiện tại (mặc định `1`) |

**Response:**
```json
{
  "status": true,
  "items": [
    {
      "_id": "…",
      "name": "…",
      "slug": "…",
      "origin_name": "…",
      "thumb_url": "…",
      "poster_url": "…",
      "year": 2024,
      "modified": { "time": "…" }
    }
  ],
  "pathImage": "https://phimapi.com/uploads/movies/",
  "pagination": {
    "totalItems": 100,
    "totalItemsPerPage": 24,
    "currentPage": 1,
    "totalPages": 5
  }
}
```

---

### 3. Phim mới (v1)
```
GET /v1/api/danh-sach
```
Danh sách "Phim Mới" thuộc khối Version 1, kèm `seoOnPage`, `breadCrumb`, `params`. Không cần slug. Hỗ trợ toàn bộ bộ lọc chung.

**Example:**
```
GET /v1/api/danh-sach?page=1
```

**Response:**
```json
{
  "status": "success",
  "message": "",
  "data": {
    "items": [
      {
        "tmdb": {
          "id": "718789",
          "type": "movie",
          "season": null,
          "vote_average": 6.887,
          "vote_count": 3703
        },
        "imdb": {
          "id": null,
          "vote_average": 0,
          "vote_count": 0
        },
        "modified": { "time": "2026-01-23T09:07:25.000Z" },
        "_id": "54229abfcfa5649e7003b83dd4755294",
        "name": "Lightyear: Cảnh Sát Vũ Trụ",
        "slug": "lightyear-canh-sat-vu-tru",
        "origin_name": "Lightyear",
        "alternative_names": [],
        "type": "hoathinh",
        "thumb_url": "c34d0de9b0d8383ae31ac2d13e74a924.jpg",
        "poster_url": "c34d0de9b0d8383ae31ac2d13e74a924.jpg",
        "sub_docquyen": false,
        "chieurap": true,
        "time": "105 phút",
        "episode_current": "Full",
        "quality": "FHD",
        "lang": "Vietsub + Lồng Tiếng",
        "lang_key": ["vs"],
        "year": 2022,
        "category": [{ "name": "Khoa Học", "slug": "khoa-hoc", "id": "6a4927308e6c3c87500b802e" }],
        "country": [{ "name": "Âu Mỹ", "slug": "au-my", "id": "6a4927308e6c3c87500b8006" }],
        "last_episodes": [{ "server_name": "Vietsub", "is_ai": false, "name": "Full" }]
      }
    ],
    "params": {
      "type_slug": "danh-sach",
      "slug": "",
      "filterCategory": [""],
      "filterCountry": [""],
      "filterYear": "",
      "filterType": "",
      "sortField": "modified.time",
      "sortType": "desc",
      "pagination": {
        "totalItems": 100,
        "totalItemsPerPage": 24,
        "currentPage": 1,
        "pageRanges": 5
      }
    }
  }
}
```

---

### 4. Danh sách phim theo loại (Classic)
```
GET /danh-sach/{type}
```
API cũ của phiên bản trước.

**Path Parameters:**

| Param | Required | Type | Values |
|-------|----------|------|--------|
| `type` | ✅ Yes | string | `phim-le`, `phim-bo`, `hoat-hinh`, `tv-shows`, `phim-chieu-rap` |

**Query Parameters:** `page` (integer, optional).

**Response:**
```json
{
  "status": true,
  "msg": "done",
  "items": [
    {
      "tmdb": { "id": "233968", "type": "tv", "season": 1, "vote_average": 9, "vote_count": 2 },
      "imdb": { "id": null, "vote_average": 0, "vote_count": 0 },
      "modified": { "time": "2025-06-26T08:57:10.000Z" },
      "_id": "5694b3b8e68d534f207261f9217afb73",
      "name": "A Mạch Tòng Quân",
      "slug": "a-mach-tong-quan",
      "origin_name": "Fighting For Love",
      "poster_url": "https://phimimg.com/upload/vod/20250626-1/e1e5b9…",
      "thumb_url": "https://phimimg.com/upload/vod/20250626-1/e1e5b9…",
      "year": 2024
    }
  ],
  "pagination": {
    "totalItems": 16,
    "totalItemsPerPage": 24,
    "currentPage": 1,
    "totalPages": 1
  }
}
```

---

### 5. Danh sách phim theo loại (v1 — bộ lọc đầy đủ)
```
GET /v1/api/danh-sach/{type}
```
Định dạng v1 đầy đủ (`seoOnPage`, `breadCrumb`, `params.pagination`), hỗ trợ toàn bộ tham số ở mục **Common Filter & Sort Parameters**.

**Path Parameters:**

| Param | Required | Type | Values |
|-------|----------|------|--------|
| `type` | ✅ Yes | string | `phim-le`, `phim-bo`, `hoat-hinh`, `tv-shows` |

**Example:**
```
GET /v1/api/danh-sach/phim-le?country=han-quoc&year=2024
```

---

### 6. Thông tin phim (Format 1 — theo Slug)
```
GET /phim/{slug}
```
Chi tiết một phim theo `slug`, gồm thông tin `movie` và danh sách tập `episodes` tách ngoài `movie`.

**Path Parameters:**

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `slug` | ✅ Yes | string | Slug của phim |

**Response:**
```json
{
  "status": true,
  "msg": "",
  "movie": {
    "tmdb": { "id": "718789", "type": "movie", "season": null, "vote_average": 6.887, "vote_count": 3703 },
    "imdb": { "id": null, "vote_average": 0, "vote_count": 0 },
    "created": { "time": "2023-09-13T03:39:44.000Z" },
    "modified": { "time": "2026-01-23T09:07:25.000Z" },
    "_id": "54229abfcfa5649e7003b83dd4755294",
    "name": "Lightyear: Cảnh Sát Vũ Trụ",
    "slug": "lightyear-canh-sat-vu-tru",
    "origin_name": "Lightyear",
    "alternative_names": [],
    "content": "<p>Nội dung mô tả...</p>",
    "type": "hoathinh",
    "status": "completed",
    "thumb_url": "https://phimimg.com/upload/vod/20260123-1/c34d0d…",
    "poster_url": "https://phimimg.com/upload/vod/20260123-1/c34d0d…",
    "is_copyright": false,
    "sub_docquyen": false,
    "chieurap": true,
    "is_published": true,
    "trailer_url": "https://www.youtube.com/watch?v=eMZVWnhGeEE",
    "time": "105 phút",
    "episode_current": "Full",
    "episode_total": 1,
    "quality": "FHD",
    "lang": "Vietsub + Lồng Tiếng",
    "lang_key": ["vs"],
    "notify": "",
    "showtimes": "",
    "year": 2022,
    "view": 0,
    "actor": ["Chris Evans"],
    "director": ["Angus MacLane"],
    "category": [{ "name": "Khoa Học", "slug": "khoa-hoc", "id": "6a4927308e6c3c87500b802e" }],
    "country": [{ "name": "Âu Mỹ", "slug": "au-my", "id": "6a4927308e6c3c87500b8006" }]
  },
  "episodes": [
    {
      "server_name": "Vietsub",
      "is_ai": false,
      "server_data": [
        {
          "name": "Full",
          "slug": "full",
          "filename": "Lightyear: Cảnh Sát Vũ Trụ - Lightyear - 2022 - FHD",
          "link_embed": "https://player.phimapi.com/player/?url=https://s6.…",
          "link_m3u8": "https://s6.cdn-player.com/20260123/t2a4G3hc/index.m3u8"
        }
      ]
    }
  ]
}
```

---

### 7. Thông tin phim theo ID
```
GET /phim/id/{id}
```
Như Format 1 (`/phim/{slug}`) nhưng tra cứu theo `_id` của phim.

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `id` | ✅ Yes | string | `_id` của phim |

**Example:** `GET /phim/id/665f0a1b2c3d4e5f`

---

### 8. Thông tin phim theo TMDB
```
GET /tmdb/{type}/{id}
```
Tra cứu phim theo mã TheMovieDB. Trả về Format 1 (`movie` + `episodes`).

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `type` | ✅ Yes | string | `movie` \| `tv` |
| `id` | ✅ Yes | number | ID của TMDB |

**Example:** `GET /tmdb/movie/299534`

---

### 9. Thông tin phim theo IMDB
```
GET /imdb/title/{id}
```
Tra cứu phim theo mã IMDB. Trả về Format 1 (`movie` + `episodes`).

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `id` | ✅ Yes | string | ID của IMDB (vd: `tt36596650`) |

**Example:** `GET /imdb/title/tt36596650`

---

### 10. Thông tin phim (v1 — Format 2)
```
GET /v1/api/phim/{slug}
```
Chi tiết phim theo định dạng v1 (Format 2), bọc trong `data` kèm `params` và `item` (trong `item` chứa luôn `episodes`, `thumb_url`/`poster_url` là đường dẫn tương đối).

**Response:**
```json
{
  "status": "success",
  "message": "",
  "data": {
    "params": {
      "slug": "lightyear-canh-sat-vu-tru",
      "includeUnpublished": false
    },
    "item": {
      "_id": "54229abfcfa5649e7003b83dd4755294",
      "name": "Lightyear: Cảnh Sát Vũ Trụ",
      "slug": "lightyear-canh-sat-vu-tru",
      "thumb_url": "upload/vod/20260123-1/c34d0de9b0d8383ae31ac2d13e74…",
      "poster_url": "upload/vod/20260123-1/c34d0de9b0d8383ae31ac2d13e74…",
      "episodes": [
        {
          "server_name": "Vietsub",
          "is_ai": false,
          "server_data": [
            {
              "name": "Full",
              "slug": "full",
              "filename": "…",
              "link_embed": "https://player.phimapi.com/player/?url=https://s6.…",
              "link_m3u8": "https://s6.cdn-player.com/20260123/t2a4G3hc/index.m3u8"
            }
          ]
        }
      ]
    }
  }
}
```

---

### 11. Hình ảnh của phim
```
GET /v1/api/phim/{slug}/images
```
Danh sách hình ảnh (poster, backdrop…) từ TMDB của phim.

**Response:**
```json
{
  "success": true,
  "message": "success",
  "status_code": 200,
  "data": {
    "tmdb_id": 718789,
    "tmdb_type": "movie",
    "slug": "lightyear-canh-sat-vu-tru",
    "imdb_id": null,
    "image_sizes": {
      "backdrop": {
        "original": "https://image.tmdb.org/t/p/original",
        "w1280": "https://image.tmdb.org/t/p/w1280",
        "w780": "https://image.tmdb.org/t/p/w780",
        "w300": "https://image.tmdb.org/t/p/w300"
      },
      "poster": {
        "original": "https://image.tmdb.org/t/p/original",
        "w780": "https://image.tmdb.org/t/p/w780",
        "w500": "https://image.tmdb.org/t/p/w500",
        "w342": "https://image.tmdb.org/t/p/w342",
        "w185": "https://image.tmdb.org/t/p/w185",
        "w154": "https://image.tmdb.org/t/p/w154",
        "w92": "https://image.tmdb.org/t/p/w92"
      }
    },
    "images": []
  }
}
```

---

### 12. Diễn viên & ê-kíp
```
GET /v1/api/phim/{slug}/peoples
```
Danh sách diễn viên, đạo diễn và nhân sự của phim.

**Response:**
```json
{
  "success": true,
  "message": "success",
  "status_code": 200,
  "data": {
    "tmdb_id": 718789,
    "tmdb_type": "movie",
    "slug": "lightyear-canh-sat-vu-tru",
    "imdb_id": null,
    "profile_sizes": {
      "h632": "https://image.tmdb.org/t/p/h632",
      "original": "https://image.tmdb.org/t/p/original",
      "w185": "https://image.tmdb.org/t/p/w185",
      "w45": "https://image.tmdb.org/t/p/w45"
    },
    "peoples": []
  }
}
```

---

### 13. Từ khóa của phim
```
GET /v1/api/phim/{slug}/keywords
```
Danh sách từ khóa (keywords) gắn với phim.

**Response:**
```json
{
  "success": true,
  "message": "success",
  "status_code": 200,
  "data": {
    "tmdb_id": 718789,
    "tmdb_type": "movie",
    "slug": "lightyear-canh-sat-vu-tru",
    "imdb_id": null,
    "keywords": []
  }
}
```

---

### 14. Danh sách thể loại
```
GET /the-loai
```
Lấy toàn bộ thể loại (tên + slug). Cũng có bản v1: `GET /v1/api/the-loai`.

**Response:**
```json
{
  "status": "success",
  "message": "",
  "data": {
    "items": [
      { "_id": "6a4927308e6c3c87500b802a", "name": "Bí Ẩn", "slug": "bi-an" }
    ]
  }
}
```

**Known genres (26):**
| Slug | Name |
|------|------|
| `bi-an` | Bí Ẩn |
| `chien-tranh` | Chiến Tranh |
| `chinh-kich` | Chính Kịch |
| `co-trang` | Cổ Trang |
| `gia-dinh` | Gia Đình |
| `hai-huoc` | Hài Hước |
| `hanh-dong` | Hành Động |
| `hinh-su` | Hình Sự |
| `hoc-duong` | Học Đường |
| `khoa-hoc` | Khoa Học |
| `kinh-di` | Kinh Dị |
| `kinh-dien` | Kinh Điển |
| `lich-su` | Lịch Sử |
| `mien-tay` | Miền Tây |
| `phim-18` | Phim 18+ |
| `phim-ngan` | Phim Ngắn |
| `phieu-luu` | Phiêu Lưu |
| `than-thoai` | Thần Thoại |
| `the-thao` | Thể Thao |
| `tre-em` | Trẻ Em |
| `tai-lieu` | Tài Liệu |
| `tam-ly` | Tâm Lý |
| `tinh-cam` | Tình Cảm |
| `vien-tuong` | Viễn Tưởng |
| `vo-thuat` | Võ Thuật |
| `am-nhac` | Âm Nhạc |

---

### 15. Phim theo thể loại
```
GET /v1/api/the-loai/{slug}?page={page}&...
```
Danh sách phim thuộc một thể loại, hỗ trợ toàn bộ bộ lọc chung.

**Example:** `GET /v1/api/the-loai/hanh-dong?page=1`

---

### 16. Danh sách quốc gia
```
GET /quoc-gia
```
Lấy toàn bộ quốc gia (tên + slug). Cũng có bản v1: `GET /v1/api/quoc-gia`.

**Response:**
```json
{
  "status": "success",
  "message": "",
  "data": {
    "items": [
      { "_id": "6a4927308e6c3c87500b8008", "name": "Anh", "slug": "anh" }
    ]
  }
}
```

**Known countries (36):**
| Slug | Name | Slug | Name |
|------|------|------|------|
| `anh` | Anh | `quoc-gia-khac` | Quốc Gia Khác |
| `ba-lan` | Ba Lan | `thai-lan` | Thái Lan |
| `brazil` | Brazil | `tho-nhi-ky` | Thổ Nhĩ Kỳ |
| `bo-dao-nha` | Bồ Đào Nha | `thuy-si` | Thụy Sĩ |
| `canada` | Canada | `thuy-dien` | Thụy Điển |
| `chau-phi` | Châu Phi | `trung-quoc` | Trung Quốc |
| `ha-lan` | Hà Lan | `tay-ban-nha` | Tây Ban Nha |
| `han-quoc` | Hàn Quốc | `uae` | UAE |
| `hong-kong` | Hồng Kông | `ukraina` | Ukraina |
| `indonesia` | Indonesia | `viet-nam` | Việt Nam |
| `malaysia` | Malaysia | `au-my` | Âu Mỹ |
| `mexico` | Mexico | `uc` | Úc |
| `na-uy` | Na Uy | `y` | Ý |
| `nam-phi` | Nam Phi | `dan-mach` | Đan Mạch |
| `nga` | Nga | `dai-loan` | Đài Loan |
| `nhat-ban` | Nhật Bản | `duc` | Đức |
| `philippines` | Philippines | `a-rap-xe-ut` | Ả Rập Xê Út |
| `phap` | Pháp | `an-do` | Ấn Độ |

---

### 17. Phim theo quốc gia
```
GET /v1/api/quoc-gia/{slug}?page={page}&...
```
Danh sách phim thuộc một quốc gia, hỗ trợ toàn bộ bộ lọc chung.

**Example:** `GET /v1/api/quoc-gia/han-quoc?year=2024`

---

### 18. Danh sách năm phát hành
```
GET /nam-phat-hanh
```
Lấy danh sách năm phát hành, từ năm hiện tại về `1911` (mới nhất trước). Không có tham số.

**Response:**
```json
{
  "status": "success",
  "data": {
    "items": [
      { "year": 2026 },
      { "year": 2025 }
    ]
  }
}
```

---

### 19. Phim theo năm phát hành
```
GET /v1/api/nam/{year}?page={page}&...
```
Danh sách phim theo năm phát hành, hỗ trợ toàn bộ bộ lọc chung.

**Example:** `GET /v1/api/nam/2024?category=hoat-hinh`

---

### 20. Tìm kiếm phim
```
GET /v1/api/tim-kiem?keyword={keyword}&limit={limit}&page={page}
```
Tìm phim theo từ khóa; khớp cả tên tiếng Việt và tên gốc. Hỗ trợ toàn bộ bộ lọc chung và `limit` (mặc định `10`, tối đa `64`).

| Param | Required | Type | Description |
|-------|----------|------|-------------|
| `keyword` | ✅ Yes | string | Từ khóa tìm kiếm |
| `limit` | No | integer | Số phim mỗi trang (mặc định `10`, tối đa `64`) |
| `page` | No | integer | Trang hiện tại (mặc định `1`) |

**Example:** `GET /v1/api/tim-kiem?keyword=avengers&limit=10`

---

## Image CDN & Helpers

Các endpoint cổ điển (`/danh-sach/...`, `/phim/{slug}`) thường trả về URL đầy đủ (`https://phimimg.com/upload/vod/...`), trong khi các endpoint `/v1/api/...` trả về tên file hoặc đường dẫn tương đối (`upload/vod/...` hoặc `abc.jpg`).

```js
const CDN_IMG = "https://phimimg.com";

export const imgUrl = (url, pathImage) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  if (url.startsWith("upload/")) return `${CDN_IMG}/${url}`;
  const base = pathImage || `${CDN_IMG}/upload/vod/`;
  return `${base.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
};
```

> **TMDB Images:** Các endpoint `/images` và `/peoples` trả về `image_sizes` / `profile_sizes` với base URL `https://image.tmdb.org/t/p/{size}` (vd: `w500`, `w1280`, `original`).

---

## Response Structures & Helpers

### Classic List (`/danh-sach/phim-moi-cap-nhat`, `/danh-sach/{type}`, `/v1/api/home`)
- `items` nằm ở top-level (`res.items`)
- `pagination` nằm ở top-level (`res.pagination`)

### v1 List (`/v1/api/danh-sach`, `/v1/api/the-loai/{slug}`, `/v1/api/quoc-gia/{slug}`, `/v1/api/nam/{year}`, `/v1/api/tim-kiem`)
- `items` nằm trong `res.data.items`
- `pagination` nằm trong `res.data.params.pagination`

### Detail Format 1 (`/phim/{slug}`, `/phim/id/{id}`, `/tmdb/{type}/{id}`, `/imdb/title/{id}`)
- `movie` và `episodes` tách riêng ở top-level: `{ status, msg, movie, episodes }`

### Detail Format 2 (`/v1/api/phim/{slug}`)
- Bọc trong `data.item`, trong đó `episodes` nằm bên trong `data.item.episodes`

```js
export const parseItems = (r) => {
  if (Array.isArray(r?.items)) return r.items;
  if (Array.isArray(r?.data?.items)) return r.data.items;
  if (Array.isArray(r?.data)) return r.data;
  return [];
};

export const parseMovieDetail = (r) => {
  if (r?.movie) return { movie: r.movie, episodes: r.episodes || [] };
  const item = r?.data?.item;
  if (item) return { movie: item, episodes: item.episodes || [] };
  return { movie: null, episodes: [] };
};
```

---

## Filter Examples

```js
// Phim bộ Hàn Quốc năm 2024
GET /v1/api/danh-sach/phim-bo?country=han-quoc&year=2024&page=1

// Phim lẻ thể loại hành động, sắp xếp mới nhất
GET /v1/api/danh-sach/phim-le?category=hanh-dong&sort_field=modified.time&sort_type=desc

// Tìm kiếm "avengers" giới hạn 10 kết quả
GET /v1/api/tim-kiem?keyword=avengers&limit=10&page=1

// Phim năm 2024 thể loại hoạt hình
GET /v1/api/nam/2024?category=hoat-hinh
```

---

## Route Mapping (GienPhim)

| UI Route | API Call |
|----------|----------|
| `/home` | `GET /v1/api/home` |
| `/phim-moi` | `GET /v1/api/danh-sach` |
| `/phim-bo` | `GET /v1/api/danh-sach/phim-bo` |
| `/phim-le` | `GET /v1/api/danh-sach/phim-le` |
| `/hoat-hinh` | `GET /v1/api/danh-sach/hoat-hinh` |
| `/tv-shows` | `GET /v1/api/danh-sach/tv-shows` |
| `/quoc-gia/:slug` | `GET /v1/api/quoc-gia/{slug}` |
| `/the-loai/:slug` | `GET /v1/api/the-loai/{slug}` |
| `/nam/:year` | `GET /v1/api/nam/{year}` |
| `/phim/:slug` | `GET /phim/{slug}` |
| `/tim-kiem?keyword=` | `GET /v1/api/tim-kiem?keyword=` |
