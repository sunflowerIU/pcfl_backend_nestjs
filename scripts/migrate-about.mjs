import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import pg from 'pg';

const frontendImages = 'D:/Productions/cattlefodderIndustries/PCFL_FRONTEND/public/images';

const board = [
  { name: 'Gopal Thapa', honorifics: 'Mr.', title: 'Executive Chairman', image: 'branding/Chairman.webp', bio: "Gopal Thapa is an agribusiness entrepreneur with over 12 years of experience in Nepal's agriculture and livestock sectors. Through sustained engagement with livestock farmers and rural communities, he has focused on raising agricultural productivity, lowering production costs, and advancing the commercialization of farming practices. As Chairman of Progressive Cattle Fodder Industries Ltd., he leads the company's strategy for strengthening Nepal's livestock value chain and modernizing fodder production." },
  { name: 'Keshav Bhasyal, PhD', honorifics: 'Dr.', title: 'Director', image: 'Personalities/Per_4.png', bio: 'Dr. Keshav Bhasyal is an international relations and labour policy expert with over 15 years of experience in policy development, labour migration, employment, and social protection. He holds a PhD in International Relations from Jawaharlal Nehru University and has worked with the ILO, World Bank, Asian Development Bank, the Government of Nepal, and Tribhuvan University on policy reform and institutional development.' },
  { name: 'Surya Prasad Sedhai', honorifics: 'Mr.', title: 'Director', image: 'Personalities/Per_2.jpeg', bio: 'Surya Prasad Sedhai is a public administration and governance professional with over 30 years of service in the Government of Nepal, including as Joint Secretary at the Ministry of Home Affairs and National Director of the Nepal National Single Window Project. He led the integration of 47 government agencies to modernize trade facilitation in line with WTO and WCO standards.' },
  { name: 'Bidur Prasad Pandit', honorifics: 'Dr.', title: 'Director', image: 'Personalities/Per_1.jpeg', bio: 'Dr. Bidur Prasad Pandit is a medical professional and investor with over eight years of experience in investment management across renewable energy, tourism, agriculture, and capital markets. His work spans project financing, investment analysis, and corporate governance, supporting the growth of infrastructure and manufacturing ventures.' },
  { name: 'Dhiraj Koirala', honorifics: 'Mr.', title: 'Director', image: 'Personalities/Per_3.jpeg', bio: "Dhiraj Koirala is an international development professional with over 15 years of experience with the United Nations, the International Organization for Migration, and government institutions across Nepal, the United States, Qatar, and Central Africa. He holds a master's degree in political science and a certificate in peace and conflict management." },
];

const team = [
  { name: 'Sunil Pandey', honorifics: 'Mr.', title: 'Production Manager', image: 'Personalities/emp_1.webp' },
  { name: 'Subhadra Pandey Thapa', honorifics: 'Mrs.', title: 'Company Secretary', image: 'Personalities/emp_2.webp' },
  { name: 'Devendra Kr. Yadav', honorifics: 'Mr.', title: 'Office Manager', image: 'Personalities/emp_7.jpeg' },
  { name: 'Gokarna Budhathoki', honorifics: 'Mr.', title: 'Plant Assistant', image: 'Personalities/emp_4.webp' },
  { name: 'Ladali Gupta', honorifics: 'Er.', title: 'International Business Executive', image: 'Personalities/emp_5.png' },
  { name: 'Diwash Acharya', honorifics: 'Mr.', title: 'IT Head', image: 'Personalities/emp_6.png' },
  { name: 'Amrita Bhattarai', honorifics: 'Mrs.', title: 'Accountant', image: 'Personalities/emp_8.jpeg' },
  { name: 'Harish Pant', honorifics: 'Mr.', title: 'Veterinary Technician', image: 'Personalities/emp_9.png' },
];

const content = [
  ['about_company', 'About PCFL', 'PCFL Ltd. is a trusted manufacturer of high-quality bale silage, dedicated to improving livestock nutrition and supporting sustainable agricultural practices.'],
  ['chairman_message', 'Message from our Chairman', '"At PCFL, we are driven by a mission to empower farmers with sustainable, high-quality fodder solutions."'],
  ['mission', 'Our Mission', 'To produce and deliver high-quality, scientifically formulated and sustainable silage and livestock feed that enhance animal health, productivity and farm profitability while establishing Nepal as a trusted source of premium livestock nutrition products in domestic and international markets.'],
  ['vision', 'Our Vision', 'To become a leading and trusted livestock nutrition company from Nepal by transforming dairy and livestock farming through superior nutrition, innovation, quality, sustainability and access to international markets.'],
];

const endpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, '');
const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
if (!process.env.DATABASE_URL || !privateKey || !endpoint) throw new Error('Database and ImageKit configuration are required');
const authorization = `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`;
const db = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });

async function upload(person, area) {
  const source = join(frontendImages, person.image);
  const bytes = await readFile(source);
  const fileName = `about-${person.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}${extname(source)}`;
  const folder = `/pcfl/${area}/`;
  const existingResponse = await fetch(`https://api.imagekit.io/v1/files?${new URLSearchParams({ path: folder, type: 'file', fileType: 'image', skip: '0', limit: '100' })}`, { headers: { Authorization: authorization }, signal: AbortSignal.timeout(15000) });
  if (!existingResponse.ok) throw new Error(`ImageKit list failed (${existingResponse.status})`);
  const existing = (await existingResponse.json()).find((file) => file.name === fileName);
  if (existing) return existing.url;

  const form = new FormData();
  form.set('file', new Blob([bytes]), fileName);
  form.set('fileName', fileName);
  form.set('folder', folder);
  form.set('useUniqueFileName', 'false');
  const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST', headers: { Authorization: authorization }, body: form, signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(`ImageKit upload failed for ${person.name} (${response.status})`);
  const uploaded = await response.json();
  if (typeof uploaded.url !== 'string' || !uploaded.url.startsWith(`${endpoint}/`)) throw new Error(`Unexpected ImageKit URL for ${person.name}`);
  return uploaded.url;
}

async function migratePeople(people, table, area, orderColumn) {
  const existing = await db.query(`SELECT id, full_name, image_url FROM ${table}`);
  for (const [index, person] of people.entries()) {
    const row = existing.rows.find((item) => item.full_name.trim().toLowerCase() === person.name.toLowerCase());
    const imageUrl = row?.image_url?.startsWith(`${endpoint}/`) ? row.image_url : await upload(person, area);
    if (row) {
      await db.query(`UPDATE ${table} SET title=$1, honorifics=$2, bio=$3, image_url=$4, ${orderColumn}=$5, is_published=true, updated_at=NOW() WHERE id=$6`, [person.title, person.honorifics, person.bio ?? null, imageUrl, index + 1, row.id]);
      console.log(`Updated ${area}: ${person.name}`);
    } else {
      const creator = await db.query("SELECT id FROM users WHERE role='superadmin' ORDER BY created_at LIMIT 1");
      if (!creator.rows[0]) throw new Error('A superadmin account is required to create members');
      await db.query(`INSERT INTO ${table} (full_name,title,honorifics,bio,image_url,${orderColumn},is_published,created_by) VALUES ($1,$2,$3,$4,$5,$6,true,$7)`, [person.name, person.title, person.honorifics, person.bio ?? null, imageUrl, index + 1, creator.rows[0].id]);
      console.log(`Created ${area}: ${person.name}`);
    }
  }
}

try {
  await db.connect();
  for (const [key, title, value] of content) {
    await db.query('UPDATE content_blocks SET title=$1, content=$2, is_published=true, updated_at=NOW() WHERE key=$3', [title, value, key]);
  }
  await migratePeople(board, 'board_members', 'board-member', 'sort_order');
  await migratePeople(team, 'team_members', 'team-member', 'display_order');
  console.log('About migration complete');
} finally {
  await db.end().catch(() => {});
}
