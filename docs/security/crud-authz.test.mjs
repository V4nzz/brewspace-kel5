// tests/security/crud-authz.test.mjs
// Uji UPDATE, DELETE, dan PENOLAKAN (401/403/404/422) untuk ulasan dan kafe (Admin).
// Disusun dari struktur route repo brewspace-kel5 (app/api/...).
//
// Jalankan (Node 20+, server `npm run dev` harus menyala):
//   $env:BASE_URL="http://localhost:3000"; $env:ADMIN_USERNAME="..."; $env:ADMIN_PASSWORD="..."
//   node --test --test-reporter=spec tests/security/crud-authz.test.mjs
//
// Opsional: $env:CAFE_ID (kafe yang sudah ada), $env:CATEGORY_ID (kategori yang sudah ada).
// >>> Bagian "KONFIGURASI" di bawah adalah ASUMSI. Cocokkan dengan kode route Ivan. <<<

import { describe, test, before } from "node:test";
import assert from "node:assert/strict";

// ---------- KONFIGURASI (cocokkan dengan kode) ----------
const ROUTES = {
  register: "/api/auth/register",
  login: "/api/auth/login",
  reviews: "/api/reviews", // POST  : buat ulasan
  review: (id) => `/api/reviews/${id}`, // PUT, DELETE : ubah / hapus ulasan sendiri
  myReviews: "/api/reviews/me", // GET   : ulasan milik sendiri (dipakai untuk verifikasi)
  adminCafes: "/api/admin/cafes", // GET (daftar), POST (buat)
  adminCafe: (id) => `/api/admin/cafes/${id}`, // PUT, DELETE (GET bila ada)
  adminReview: (id) => `/api/admin/reviews/${id}`, // DELETE : moderasi / hapus ulasan siapa pun
};
const reviewBody = (cafeId, rating, comment) => ({
  cafe_id: cafeId,
  rating,
  comment,
}); // nama field? cafe_id / cafeId
const updateBody = (rating, comment, extra = {}) => ({
  rating,
  comment,
  ...extra,
});
const CAFE_BODY = {
  name: "Kafe QA",
  address: "Jl. Uji No. 1",
  description: "Kafe untuk pengujian",
  category_id: Number(process.env.CATEGORY_ID ?? 1),
  status: "published",
};
const ID_OF = (j) =>
  j?.id ??
  j?.data?.id ??
  j?.review?.id ??
  j?.cafe?.id ??
  j?.data?.review?.id ??
  j?.data?.cafe?.id;
// ---------------------------------------------------------

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const ADMIN_USER = process.env.ADMIN_USERNAME;
const ADMIN_PASS = process.env.ADMIN_PASSWORD;
const HAS_ADMIN = Boolean(ADMIN_USER && ADMIN_PASS);
const RUN = Date.now().toString(36);
const PASSWORD = "Qa!Test#12345";

function cookieFrom(res) {
  const list =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : res.headers.get("set-cookie")
        ? [res.headers.get("set-cookie")]
        : [];
  return list
    .map((c) => c.split(";")[0])
    .filter((c) => !/=\s*$/.test(c))
    .join("; ");
}

async function api(
  path,
  { method = "GET", body, cookie, origin, headers = {} } = {},
) {
  const res = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(method !== "GET" && { Origin: origin ?? BASE }),
      ...(cookie && { Cookie: cookie }),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, text, json, cookie: cookieFrom(res) };
}

const oneOf = (status, allowed, msg = "") =>
  assert.ok(
    allowed.includes(status),
    `status ${status}, diharapkan salah satu dari ${allowed.join("/")}. ${msg}`,
  );

// Cari objek ber-id tertentu di mana pun dalam JSON (tahan terhadap bentuk respons yang berbeda).
function deepFind(node, id) {
  if (Array.isArray(node)) {
    for (const x of node) {
      const r = deepFind(x, id);
      if (r) return r;
    }
    return null;
  }
  if (node && typeof node === "object") {
    if (String(node.id) === String(id)) return node;
    for (const v of Object.values(node)) {
      const r = deepFind(v, id);
      if (r) return r;
    }
  }
  return null;
}

async function makeUser(tag) {
  const u = {
    username: `qa_${tag}_${RUN}`,
    name: `QA ${tag}`,
    email: `qa_${tag}_${RUN}@example.test`,
    password: PASSWORD,
  };
  const reg = await api(ROUTES.register, { method: "POST", body: u });
  oneOf(reg.status, [200, 201], reg.text);
  const log = await api(ROUTES.login, {
    method: "POST",
    body: { username: u.username, password: u.password },
  });
  assert.equal(log.status, 200, log.text);
  return { ...u, cookie: log.cookie };
}

let cafeId = process.env.CAFE_ID ? Number(process.env.CAFE_ID) : undefined;
let adminCookie, userA, userB;

async function newReview(cookie, rating = 4, comment = "Ulasan uji awal") {
  const r = await api(ROUTES.reviews, {
    method: "POST",
    cookie,
    body: reviewBody(cafeId, rating, comment),
  });
  oneOf(r.status, [200, 201], `gagal membuat ulasan uji: ${r.text}`);
  const id = ID_OF(r.json);
  assert.ok(id, `respons pembuatan ulasan harus memuat id: ${r.text}`);
  return id;
}
// Baca ulasan milik pemilik lewat GET /api/reviews/me (null bila tidak ada).
async function mine(id, cookie) {
  const r = await api(ROUTES.myReviews, { cookie });
  assert.equal(r.status, 200, `GET ${ROUTES.myReviews}: ${r.text}`);
  return deepFind(r.json, id);
}
async function cafeById(id) {
  const direct = await api(ROUTES.adminCafe(id), { cookie: adminCookie });
  if (direct.status !== 405)
    return direct.status === 200
      ? (deepFind(direct.json, id) ?? direct.json)
      : null;
  const list = await api(ROUTES.adminCafes, { cookie: adminCookie });
  return deepFind(list.json, id);
}

before(async () => {
  userA = await makeUser("a");
  userB = await makeUser("b");
  if (HAS_ADMIN) {
    const l = await api(ROUTES.login, {
      method: "POST",
      body: { username: ADMIN_USER, password: ADMIN_PASS },
    });
    assert.equal(l.status, 200, `login admin gagal: ${l.text}`);
    adminCookie = l.cookie;
    if (!cafeId) {
      const c = await api(ROUTES.adminCafes, {
        method: "POST",
        cookie: adminCookie,
        body: CAFE_BODY,
      });
      oneOf(c.status, [200, 201], c.text);
      cafeId = ID_OF(c.json);
    }
  }
  assert.ok(
    cafeId,
    "Isi CAFE_ID atau sediakan ADMIN_USERNAME/ADMIN_PASSWORD agar kafe uji bisa dibuat",
  );
});

describe("UPDATE ulasan oleh pemilik", () => {
  test("UPD-01 pemilik mengubah ulasan -> berhasil dan data benar-benar berubah", async () => {
    const id = await newReview(userA.cookie);
    const r = await api(ROUTES.review(id), {
      method: "PUT",
      cookie: userA.cookie,
      body: updateBody(2, "Sudah diubah"),
    });
    oneOf(r.status, [200, 204], r.text);
    const now = await mine(id, userA.cookie);
    assert.ok(now, "ulasan harus masih ada");
    assert.equal(now.comment, "Sudah diubah");
    assert.equal(Number(now.rating), 2);
  });

  test("UPD-02 input tidak valid -> 422 dan data tidak berubah", async () => {
    const id = await newReview(userA.cookie, 5, "Asli");
    const bad = [
      updateBody(0, "x"),
      updateBody(6, "x"),
      updateBody("abc", "x"),
      updateBody(3, ""),
      updateBody(3, "a".repeat(5001)),
    ];
    for (const b of bad) {
      const r = await api(ROUTES.review(id), {
        method: "PUT",
        cookie: userA.cookie,
        body: b,
      });
      assert.equal(
        r.status,
        422,
        `payload ${JSON.stringify(b).slice(0, 60)} -> ${r.status} ${r.text}`,
      );
    }
    assert.equal(
      (await mine(id, userA.cookie)).comment,
      "Asli",
      "data harus tetap seperti semula",
    );
  });

  test("UPD-03 mass assignment: status/user_id/cafe_id dari input diabaikan", async () => {
    const id = await newReview(userA.cookie);
    const r = await api(ROUTES.review(id), {
      method: "PUT",
      cookie: userA.cookie,
      body: updateBody(3, "Coba naik status", {
        status: "approved",
        user_id: 999999,
        userId: 999999,
        cafe_id: 999999,
        cafeId: 999999,
      }),
    });
    oneOf(r.status, [200, 204, 422], r.text); // diabaikan (200) atau ditolak skema (422)
    const now = await mine(id, userA.cookie);
    assert.ok(now, "ulasan harus tetap milik pemilik (masih muncul di /me)");
    assert.notEqual(
      now.status,
      "approved",
      "pemilik tidak boleh menyetujui ulasannya sendiri",
    );
    assert.doesNotMatch(
      JSON.stringify(now),
      /999999/,
      "user_id/cafe_id tidak boleh berubah",
    );
  });
});

describe("DELETE ulasan oleh pemilik", () => {
  test("DEL-01 pemilik menghapus -> berhasil, lalu ulasan hilang", async () => {
    const id = await newReview(userA.cookie);
    const r = await api(ROUTES.review(id), {
      method: "DELETE",
      cookie: userA.cookie,
    });
    oneOf(r.status, [200, 204], r.text);
    assert.equal(
      await mine(id, userA.cookie),
      null,
      "ulasan harus sudah tidak ada",
    );
  });

  test("DEL-02 menghapus data yang sudah tidak ada -> 404", async () => {
    const id = await newReview(userA.cookie);
    await api(ROUTES.review(id), { method: "DELETE", cookie: userA.cookie });
    const again = await api(ROUTES.review(id), {
      method: "DELETE",
      cookie: userA.cookie,
    });
    assert.equal(again.status, 404, again.text);
  });
});

describe("PENOLAKAN akses", () => {
  test("REJ-01 tanpa login: PUT dan DELETE -> 401, data tidak berubah", async () => {
    const id = await newReview(userA.cookie, 4, "Milik A");
    const put = await api(ROUTES.review(id), {
      method: "PUT",
      body: updateBody(1, "Diretas"),
    });
    const del = await api(ROUTES.review(id), { method: "DELETE" });
    assert.equal(put.status, 401, put.text);
    assert.equal(del.status, 401, del.text);
    assert.equal((await mine(id, userA.cookie))?.comment, "Milik A");
  });

  test("REJ-02 IDOR: User B mengubah/menghapus ulasan User A -> 403 (atau 404), data utuh", async () => {
    const id = await newReview(userA.cookie, 4, "Milik A");
    const put = await api(ROUTES.review(id), {
      method: "PUT",
      cookie: userB.cookie,
      body: updateBody(1, "Diretas B"),
    });
    const del = await api(ROUTES.review(id), {
      method: "DELETE",
      cookie: userB.cookie,
    });
    oneOf(put.status, [403, 404], `PUT oleh non-pemilik: ${put.text}`);
    oneOf(del.status, [403, 404], `DELETE oleh non-pemilik: ${del.text}`);
    const now = await mine(id, userA.cookie);
    assert.ok(now, "ulasan A harus masih ada");
    assert.equal(now.comment, "Milik A");
  });

  test(
    "REJ-03 User biasa dan tamu ke endpoint Admin -> 403 / 401",
    { skip: !HAS_ADMIN && "perlu akun Admin" },
    async () => {
      const created = await api(ROUTES.adminCafes, {
        method: "POST",
        cookie: adminCookie,
        body: { ...CAFE_BODY, name: `Kafe REJ ${RUN}` },
      });
      oneOf(created.status, [200, 201], created.text);
      const kid = ID_OF(created.json);
      const rid = await newReview(userB.cookie);
      const asUser = {
        "POST kafe": await api(ROUTES.adminCafes, {
          method: "POST",
          cookie: userA.cookie,
          body: CAFE_BODY,
        }),
        "PUT kafe": await api(ROUTES.adminCafe(kid), {
          method: "PUT",
          cookie: userA.cookie,
          body: { ...CAFE_BODY, name: "Diretas" },
        }),
        "DELETE kafe": await api(ROUTES.adminCafe(kid), {
          method: "DELETE",
          cookie: userA.cookie,
        }),
        "DELETE ulasan (moderasi)": await api(ROUTES.adminReview(rid), {
          method: "DELETE",
          cookie: userA.cookie,
        }),
      };
      for (const [name, r] of Object.entries(asUser))
        assert.equal(
          r.status,
          403,
          `${name} oleh User biasa: ${r.status} ${r.text}`,
        );
      const guest = await api(ROUTES.adminCafes, {
        method: "POST",
        body: CAFE_BODY,
      });
      assert.equal(guest.status, 401, `tamu: ${guest.text}`);
      assert.ok(
        await mine(rid, userB.cookie),
        "ulasan tidak boleh terhapus oleh User biasa",
      );
      await api(ROUTES.adminCafe(kid), {
        method: "DELETE",
        cookie: adminCookie,
      }); // bersih-bersih
    },
  );

  test("REJ-04 Origin asing pada request mutasi -> ditolak (CSRF), data tidak berubah", async () => {
    const id = await newReview(userA.cookie, 4, "Aman dari CSRF");
    const r = await api(ROUTES.review(id), {
      method: "PUT",
      cookie: userA.cookie,
      origin: "https://evil.example",
      body: updateBody(1, "Via situs jahat"),
    });
    assert.equal(
      r.status,
      403,
      `request dari Origin asing harus ditolak: ${r.status} ${r.text}`,
    );
    assert.equal((await mine(id, userA.cookie))?.comment, "Aman dari CSRF");
  });

  test("REJ-05 ID tidak valid -> 400/404/422, tidak pernah 200 atau 500", async () => {
    for (const bad of [
      "abc",
      "0",
      "-1",
      "999999999",
      encodeURIComponent("1 OR 1=1"),
      encodeURIComponent("1;DROP TABLE reviews"),
    ]) {
      for (const method of ["PUT", "DELETE"]) {
        const r = await api(ROUTES.review(bad), {
          method,
          cookie: userA.cookie,
          body: method === "PUT" ? updateBody(3, "x") : undefined,
        });
        oneOf(
          r.status,
          [400, 404, 422],
          `${method} id="${decodeURIComponent(bad)}" -> ${r.status} ${r.text.slice(0, 80)}`,
        );
      }
    }
  });
});

describe(
  "Hak Admin (jalur positif)",
  { skip: !HAS_ADMIN && "perlu akun Admin" },
  () => {
    test("ADM-04 Admin menghapus ulasan milik siapa pun (moderasi) -> berhasil", async () => {
      const id = await newReview(userA.cookie);
      const r = await api(ROUTES.adminReview(id), {
        method: "DELETE",
        cookie: adminCookie,
      });
      oneOf(r.status, [200, 204], r.text);
      assert.equal(
        await mine(id, userA.cookie),
        null,
        "ulasan harus sudah terhapus",
      );
    });

    test("ADM-05 Admin CRUD kafe: buat -> ubah -> hapus", async () => {
      const c = await api(ROUTES.adminCafes, {
        method: "POST",
        cookie: adminCookie,
        body: { ...CAFE_BODY, name: `Kafe CRUD ${RUN}` },
      });
      oneOf(c.status, [200, 201], c.text);
      const kid = ID_OF(c.json);
      const u = await api(ROUTES.adminCafe(kid), {
        method: "PUT",
        cookie: adminCookie,
        body: { ...CAFE_BODY, name: `Kafe CRUD ${RUN} (ubah)` },
      });
      oneOf(u.status, [200, 204], u.text);
      assert.match(JSON.stringify(await cafeById(kid)), /\(ubah\)/);
      const d = await api(ROUTES.adminCafe(kid), {
        method: "DELETE",
        cookie: adminCookie,
      });
      oneOf(d.status, [200, 204], d.text);
      assert.equal(await cafeById(kid), null, "kafe harus sudah terhapus");
    });
  },
);
