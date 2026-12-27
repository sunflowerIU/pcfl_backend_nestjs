import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const base = process.env.SMOKE_BASE ?? 'http://127.0.0.1:43180';
let cookie = '';
const check = (condition, message) => { if (!condition) throw new Error(message); };
const request = async (method, path, body, expected = 200) => {
  const response = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json() : await response.text();
  check(response.status === expected, `${method} ${path}: expected ${expected}, got ${response.status}: ${JSON.stringify(data)}`);
  return { response, data };
};

const suffix = randomUUID().slice(0, 8);
const created = {};
try {
  const hero = await request('GET', '/api/public/hero');
  check(hero.data.data.primary_cta_text, 'hero response is missing snake_case fields');
  await request('GET', '/api/public/products');
  await request('GET', '/api/admin/stats', undefined, 401);
  const invalid = await request('POST', '/api/auth/login', { email: 'bad', password: 'x' }, 400);
  check(invalid.data.success === false, 'invalid login did not fail validation');

  const login = await request('POST', '/api/auth/login', {
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });
  cookie = login.response.headers.get('set-cookie')?.split(';')[0] ?? '';
  check(cookie.startsWith('auth_token='), 'login did not set JWT cookie');
  const me = await request('GET', '/api/auth/me');
  check(me.data.data.role === 'superadmin', 'bootstrap admin role mismatch');
  await request('GET', '/api/admin/stats');
  const qrAnalytics = await request('GET', '/api/admin/qr');
  await request('PUT', '/api/admin/qr', { new_target_url: qrAnalytics.data.target_url ?? qrAnalytics.data.qr_info.target_url });
  const redirect = await request('GET', '/r/main', undefined, 302);
  check(redirect.response.headers.has('location'), 'QR redirect has no location');

  const slug = 'smoke-' + suffix;
  const productCategory = await request('POST', '/api/admin/product-categories', {
    name: 'Smoke Product Category', slug: slug + '-product-category',
  }, 201);
  created.productCategory = productCategory.data.data.id;
  const galleryCategory = await request('POST', '/api/admin/gallery-categories', {
    name: 'Smoke Gallery Category', slug: slug + '-gallery-category',
  }, 201);
  created.galleryCategory = galleryCategory.data.data.id;
  const product = await request('POST', '/api/admin/products', {
    name: 'Smoke Product', slug, description: 'Temporary', category_id: created.productCategory, is_published: true,
  }, 201);
  created.product = product.data.data.id;
  const publicProduct = await request('GET', '/api/public/products/' + slug);
  check(publicProduct.data.data.slug === slug, 'public product lookup failed');
  await request('PUT', '/api/admin/products/' + created.product, { name: 'Updated Smoke Product' });

  const gallery = await request('POST', '/api/admin/gallery', {
    title: 'Smoke Gallery', image_url: 'https://example.test/image.png', category_id: created.galleryCategory,
  }, 201);
  created.gallery = gallery.data.data.id;
  await request('PUT', '/api/admin/gallery/' + created.gallery, { description: 'Updated smoke gallery' });
  await request('GET', '/api/public/gallery');

  const member = await request('POST', '/api/admin/board_members', {
    full_name: 'Smoke Member', title: 'Test',
  }, 201);
  created.member = member.data.data.id;
  await request('PUT', '/api/admin/board_members/' + created.member, { title: 'Updated Test' });
  await request('GET', '/api/public/board_members');

  const displayOrder = 1_000_000_000 + parseInt(suffix, 16) % 1_000_000_000;
  const teamMember = await request('POST', '/api/admin/team_members', {
    full_name: 'Smoke Team Member', title: 'Test', display_order: displayOrder,
  }, 201);
  created.teamMember = teamMember.data.data.id;
  const duplicateTeamMember = await request('POST', '/api/admin/team_members', {
    full_name: 'Duplicate Smoke Team Member', title: 'Test', display_order: displayOrder,
  }, 409);
  check(duplicateTeamMember.data.success === false, 'duplicate display order was accepted');
  await request('PUT', '/api/admin/team_members/' + created.teamMember, { title: 'Updated Test' });
  const publicTeamMembers = await request('GET', '/api/public/team_members');
  check(publicTeamMembers.data.data.some((item) => item.id === created.teamMember), 'team member is missing from public list');

  const employee = await request('POST', '/api/admin/employees', {
    email: `smoke-${suffix}@example.test`, password: 'temporary-strong-password',
    full_name: 'Smoke Admin', role: 'admin',
  }, 201);
  created.employee = employee.data.data.id;
  await request('PUT', '/api/admin/employees/' + created.employee, { title: 'Tester' });
  await request('PATCH', '/api/admin/employees/' + created.employee + '/role', { role: 'admin' });
  await request('POST', '/api/admin/employees/' + created.employee + '/reset-password', { new_password: 'another-strong-password' });
  const employeeGet = await request('GET', '/api/admin/employees/' + created.employee);
  check(employeeGet.data.data.password_hash === undefined, 'employee response leaked hash');
  await request('GET', '/api/public/employees');
  const contact = await request('GET', '/api/public/contact-info');
  await request('PUT', '/api/admin/content/contact_info', { title: contact.data.data.title });
  await request('PUT', '/api/admin/hero', { heading: hero.data.data.heading });
  await request('GET', '/api/public/about');

  const form = new FormData();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/jXcAAAAASUVORK5CYII=', 'base64');
  form.append('file', new Blob([png], { type: 'image/png' }), 'smoke.png');
  const uploaded = await fetch(base + '/api/admin/upload', {
    method: 'POST', headers: { cookie }, body: form,
  });
  const upload = await uploaded.json();
  check(uploaded.status === 200 && upload.data?.id, 'media upload failed: ' + JSON.stringify(upload));
  created.media = upload.data.id;
  const media = await fetch(base + '/api/media/' + created.media);
  check(media.status === 200 && media.headers.get('content-type')?.startsWith('image/png'), 'media fetch failed');
  console.log('Smoke checks passed: public, auth, admin, QR, products, gallery, board members, team members, employees, content, media');
} finally {
  if (cookie) {
    for (const [path, id] of [
      ['/api/admin/products/', created.product],
      ['/api/admin/gallery/', created.gallery],
      ['/api/admin/product-categories/', created.productCategory],
      ['/api/admin/gallery-categories/', created.galleryCategory],
      ['/api/admin/board_members/', created.member],
      ['/api/admin/team_members/', created.teamMember],
      ['/api/admin/employees/', created.employee],
    ]) {
      if (id) await request('DELETE', path + id);
    }
  }
  if (created.media) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    try { await pool.query('DELETE FROM media WHERE id = $1', [created.media]); }
    finally { await pool.end(); }
  }
}
