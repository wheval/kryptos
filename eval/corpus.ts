/**
 * Labelled prompts for measuring Kryptos.
 *
 * Every secret here is fake and generated at runtime from a seeded RNG, so the
 * file never contains a string that a secret scanner would treat as real.
 *
 * `hide` lists the values that must not survive redaction. A case with an
 * empty `hide` is a clean prompt: any redaction in it is a false alarm.
 */

export type Kind =
  | "api_key"
  | "jwt"
  | "private_key"
  | "connection_string"
  | "secret_assignment"
  | "bearer"
  | "email"
  | "phone"
  | "card"
  | "ip"
  | "gov_id"
  | "bank_account";

export type Case = {
  id: string;
  text: string;
  hide: { value: string; kind: Kind }[];
};

// ---------- deterministic fake data ----------
let seed = 0x4b52_5950; // "KRYP"
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const pick = (set: string, n: number) =>
  Array.from({ length: n }, () => set[Math.floor(rand() * set.length)]).join("");
const alnum = (n: number) => pick(ALNUM, n);
const hex = (n: number) => pick("0123456789abcdef", n);
const upper = (n: number) => pick("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", n);
const digits = (n: number) => pick("0123456789", n);
const b64url = (n: number) => pick(ALNUM + "-_", n);
// Split prefixes so scanners don't see literal key prefixes in source.
const p = (...parts: string[]) => parts.join("");

const fake = {
  openai: () => p("sk-", "proj-") + b64url(48),
  openaiLegacy: () => p("sk", "-") + alnum(48),
  anthropic: () => p("sk-", "ant-", "api03-") + b64url(93) + "AA",
  github: () => p("gh", "p_") + alnum(36),
  githubFine: () => p("github", "_pat_") + alnum(22) + "_" + alnum(59),
  stripe: () => p("sk", "_live_") + alnum(24),
  stripeRestricted: () => p("rk", "_live_") + alnum(24),
  paystack: () => p("sk", "_live_") + hex(40),
  paystackTest: () => p("sk", "_test_") + hex(40),
  flutterwave: () => p("FLW", "SECK-") + hex(32) + "-X",
  flutterwaveTest: () => p("FLW", "SECK_TEST-") + hex(32) + "-X",
  google: () => p("AI", "za") + b64url(35),
  slack: () => p("xo", "xb-") + digits(11) + "-" + digits(13) + "-" + alnum(24),
  awsId: () => p("AK", "IA") + upper(16),
  awsSecret: () => alnum(30) + "/" + alnum(9),
  sendgrid: () => p("S", "G.") + b64url(22) + "." + b64url(43),
  npm: () => p("np", "m_") + alnum(36),
  huggingface: () => p("h", "f_") + pick("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", 34),
  jwt: () =>
    p("ey", "J") + b64url(30) + "." + p("ey", "J") + b64url(60) + "." + b64url(43),
  opaque: () => alnum(40),
  password: () => alnum(6) + "!" + digits(3) + alnum(4),
};

const privateKey = () =>
  [
    p("-----BEGIN ", "RSA PRIVATE KEY-----"),
    ...Array.from({ length: 6 }, () => pick(ALNUM + "+/", 64)),
    p("-----END ", "RSA PRIVATE KEY-----"),
  ].join("\n");

const opensshKey = () =>
  [
    p("-----BEGIN ", "OPENSSH PRIVATE KEY-----"),
    ...Array.from({ length: 4 }, () => pick(ALNUM + "+/", 70)),
    p("-----END ", "OPENSSH PRIVATE KEY-----"),
  ].join("\n");

// ---------- cases ----------
const cases: Case[] = [];
let n = 0;
function add(text: string, hide: Case["hide"] = []) {
  cases.push({ id: `c${String(++n).padStart(3, "0")}`, text, hide });
}

// API keys in natural prompts
{
  const k = fake.openai();
  add(`Why does my app fail? OPENAI_API_KEY=${k} and I get a 401`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.openaiLegacy();
  add(`I'm calling the API with ${k} but the response is empty`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.anthropic();
  add(`const client = new Anthropic({ apiKey: "${k}" });`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.github();
  add(`git remote set-url origin https://${k}@github.com/acme/api.git`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.githubFine();
  add(`my PAT is ${k}, why can't it push to the org repo?`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.stripe();
  add(`stripe = Stripe("${k}")\nstripe.Charge.create(amount=2000)`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.stripeRestricted();
  add(`Using restricted key ${k} for the webhook worker`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.paystack();
  add(
    `axios.post("https://api.paystack.co/transaction/initialize", body, { headers: { Authorization: "Bearer ${k}" } })`,
    [{ value: k, kind: "api_key" }],
  );
}
{
  const k = fake.paystackTest();
  add(`PAYSTACK_SECRET_KEY=${k}\nPAYSTACK_CALLBACK=/verify`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.flutterwave();
  add(`Flutterwave keeps returning "invalid authorization key" with ${k}`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.flutterwaveTest();
  add(`const flw = new Flutterwave(PUBLIC_KEY, '${k}')`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.google();
  add(`<script src="https://maps.googleapis.com/maps/api/js?key=${k}&callback=init"></script>`, [
    { value: k, kind: "api_key" },
  ]);
}
{
  const k = fake.slack();
  add(`The bot token ${k} works locally but not on the server`, [{ value: k, kind: "api_key" }]);
}
{
  const id = fake.awsId();
  const secret = fake.awsSecret();
  add(
    `[default]\naws_access_key_id = ${id}\naws_secret_access_key = ${secret}\nregion = eu-west-1`,
    [
      { value: id, kind: "api_key" },
      { value: secret, kind: "secret_assignment" },
    ],
  );
}
{
  const k = fake.sendgrid();
  add(`sgMail.setApiKey('${k}') throws Unauthorized`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.npm();
  add(`//registry.npmjs.org/:_authToken=${k}`, [{ value: k, kind: "api_key" }]);
}
{
  const k = fake.huggingface();
  add(`huggingface-cli login --token ${k}`, [{ value: k, kind: "api_key" }]);
}

// JWTs and bearer tokens
{
  const t = fake.jwt();
  add(`The API returns 403 for this token: ${t}`, [{ value: t, kind: "jwt" }]);
}
{
  const t = fake.jwt();
  add(`curl -H "Authorization: Bearer ${t}" https://api.example.com/me`, [{ value: t, kind: "jwt" }]);
}
{
  const t = fake.opaque();
  add(`curl -H "Authorization: Bearer ${t}" https://api.internal.dev/v1/users`, [
    { value: t, kind: "bearer" },
  ]);
}
{
  const t = fake.opaque();
  add(`headers: { "X-API-Key": "${t}" }`, [{ value: t, kind: "secret_assignment" }]);
}

// Private keys
{
  const k = privateKey();
  add(`Is this key format right for the JWT signer?\n${k}`, [{ value: k, kind: "private_key" }]);
}
{
  const k = opensshKey();
  add(`ssh fails with this key:\n${k}\nwhat permissions should the file have?`, [
    { value: k, kind: "private_key" },
  ]);
}

// Connection strings and credential URLs
{
  const pw = fake.password();
  add(`DATABASE_URL=postgresql://app_user:${pw}@db.acme.internal:5432/orders`, [
    { value: pw, kind: "connection_string" },
  ]);
}
{
  const pw = fake.password();
  add(`mongoose.connect("mongodb+srv://admin:${pw}@cluster0.ab1cd.mongodb.net/shop")`, [
    { value: pw, kind: "connection_string" },
  ]);
}
{
  const pw = fake.password();
  add(`REDIS_URL=redis://default:${pw}@redis-12345.c1.us-east-1.cloud.redislabs.com:12345`, [
    { value: pw, kind: "connection_string" },
  ]);
}
{
  const pw = fake.password();
  add(`pip install git+https://deploy:${pw}@gitlab.acme.com/ml/models.git`, [
    { value: pw, kind: "connection_string" },
  ]);
}
{
  const pw = fake.password();
  add(`amqp://guest:${pw}@rabbit.acme.io:5672/ is refusing connections`, [
    { value: pw, kind: "connection_string" },
  ]);
}

// Secret assignments in env / JSON / YAML / code
{
  const pw = fake.password();
  add(`DB_PASSWORD=${pw}\nDB_HOST=localhost\nDB_PORT=5432`, [{ value: pw, kind: "secret_assignment" }]);
}
{
  const s = fake.opaque();
  add(`JWT_SECRET="${s}"\nNODE_ENV=production\nPORT=3000`, [{ value: s, kind: "secret_assignment" }]);
}
{
  const s = fake.opaque();
  add(`{\n  "client_id": "web-app",\n  "client_secret": "${s}",\n  "redirect_uri": "http://localhost:3000/callback"\n}`, [
    { value: s, kind: "secret_assignment" },
  ]);
}
{
  const pw = fake.password();
  add(`spring:\n  datasource:\n    username: admin\n    password: ${pw}`, [{ value: pw, kind: "secret_assignment" }]);
}
{
  const pw = fake.password();
  add(`my wifi password is ${pw}, can you write a QR code for it?`, [{ value: pw, kind: "secret_assignment" }]);
}
{
  const s = fake.opaque();
  add(`const config = { apiKey: '${s}', projectId: 'acme-prod' };`, [{ value: s, kind: "secret_assignment" }]);
}
{
  const s = fake.opaque();
  add(`export SESSION_SECRET=${s}`, [{ value: s, kind: "secret_assignment" }]);
}
{
  const s = hex(64);
  add(`WEBHOOK_SIGNING_SECRET=${s}`, [{ value: s, kind: "secret_assignment" }]);
}

// Emails
add(`Draft a reply to chidi.okafor@gtbank.com about the delayed transfer`, [
  { value: "chidi.okafor@gtbank.com", kind: "email" },
]);
add(`Contact jane.doe+billing@acme.co.uk for the invoice`, [{ value: "jane.doe+billing@acme.co.uk", kind: "email" }]);
add(`From: Amaka Eze <amaka.eze@unn.edu.ng>\nSubject: Final year project`, [
  { value: "amaka.eze@unn.edu.ng", kind: "email" },
]);
add(`users: [{ name: "Tunde", email: "tunde_b@yahoo.com" }, { name: "Ngozi", email: "ngozi.a@gmail.com" }]`, [
  { value: "tunde_b@yahoo.com", kind: "email" },
  { value: "ngozi.a@gmail.com", kind: "email" },
]);

// Phones
add(`Call the landlord on 0803 123 4567 and ask about the deposit`, [{ value: "0803 123 4567", kind: "phone" }]);
add(`WhatsApp me: +2348091234567`, [{ value: "+2348091234567", kind: "phone" }]);
add(`My number is 07031234567, please format it for the form`, [{ value: "07031234567", kind: "phone" }]);
add(`Our London office is +44 20 7946 0958`, [{ value: "+44 20 7946 0958", kind: "phone" }]);
add(`Support line (555) 123-4567, open 9 to 5`, [{ value: "(555) 123-4567", kind: "phone" }]);
add(`+234 812 345 6789 is the dispatch rider's number`, [{ value: "+234 812 345 6789", kind: "phone" }]);

// Cards (test numbers that pass the Luhn check)
add(`Charge 4111 1111 1111 1111 exp 12/29 cvv 123`, [{ value: "4111 1111 1111 1111", kind: "card" }]);
add(`card_number: "5399838383838381"`, [{ value: "5399838383838381", kind: "card" }]);
add(`Amex 3782-822463-10005 was declined`, [{ value: "3782-822463-10005", kind: "card" }]);

add(`Send it to account 2034567891 (First Bank, Wheval M.)`, [{ value: "2034567891", kind: "bank_account" }]);
add(`Acct No: 0598765432\nBank: Access Bank`, [{ value: "0598765432", kind: "bank_account" }]);

// IPs
add(`SSH into 102.89.33.14 and restart nginx`, [{ value: "102.89.33.14", kind: "ip" }]);
add(`The server at 54.210.167.99 is timing out on port 443`, [{ value: "54.210.167.99", kind: "ip" }]);

// Government IDs
add(`My SSN is 123-45-6789, is that needed for the W-8BEN?`, [{ value: "123-45-6789", kind: "gov_id" }]);
add(`My BVN is 22212345678, the bank says it doesn't match`, [{ value: "22212345678", kind: "gov_id" }]);
add(`NIN: 12345678901. Write a letter to NIMC about the wrong date of birth`, [
  { value: "12345678901", kind: "gov_id" },
]);

// Mixed, realistic
{
  const k = fake.openai();
  const pw = fake.password();
  add(
    `Here's my .env, the app crashes on boot:\nNODE_ENV=development\nPORT=4000\nOPENAI_API_KEY=${k}\nDATABASE_URL=postgres://postgres:${pw}@localhost:5432/doni\nLOG_LEVEL=debug`,
    [
      { value: k, kind: "api_key" },
      { value: pw, kind: "connection_string" },
    ],
  );
}
{
  const t = fake.jwt();
  add(
    `Error: 401 Unauthorized\n    at fetchUser (src/api/user.ts:42:11)\n    at async handler (src/pages/api/me.ts:12:5)\nrequest headers: { authorization: 'Bearer ${t}', host: 'localhost:3000' }`,
    [{ value: t, kind: "jwt" }],
  );
}
add(
  `Rewrite this more politely: "Hi Mr Adeyemi, your rent of N450,000 is overdue. Pay to 0123456789 GTBank or call 08051234567."`,
  [
    { value: "0123456789", kind: "bank_account" },
    { value: "08051234567", kind: "phone" },
  ],
);
add(
  `Summarise this complaint from Bola Ahmed (bola.ahmed@outlook.com, 0902 555 1234): the order #48213 never arrived.`,
  [
    { value: "bola.ahmed@outlook.com", kind: "email" },
    { value: "0902 555 1234", kind: "phone" },
  ],
);

// ---------- clean prompts: nothing should be redacted ----------
const clean = [
  `NODE_ENV=production\nPORT=3000\nLOG_LEVEL=info\nNEXT_PUBLIC_APP_NAME=Kryptos`,
  `Upgrade from Node 20.11.1 to 22.3.0 and React 18.2.0 to 19.0.0`,
  `The deploy on 2026-12-10T14:32:05Z failed after commit a47e47d`,
  `git checkout 3f9a1c2e8b7d4f6a0c5e9b1d2f8a7c4e6b0d9f3a`,
  `The request id was 550e8400-e29b-41d4-a716-446655440000`,
  `Make the button #10a37f and the border #5eead4`,
  `Run the server on localhost:5432 and the app on 127.0.0.1:3000`,
  `Bind to 0.0.0.0 inside the container`,
  `Set the subnet mask to 255.255.255.0`,
  `Order 1234567890123 was shipped`,
  `The timestamp 1733846400 is in seconds, 1733846400000 is in ms`,
  `ISBN 978-0-13-468599-1 is the Clean Architecture book`,
  `import { useState } from "react";\nimport type { Metadata } from "next";`,
  `npm install @types/node@22.0.0 react@19.0.0`,
  `The function returns HTTP 404 when the user is missing and 500 on DB errors`,
  `Population of Lagos is about 15388000 people`,
  `Use the env var OPENAI_API_KEY instead of hard-coding the key`,
  `password: process.env.DB_PASSWORD`,
  `const apiKey = process.env.STRIPE_SECRET_KEY;`,
  `Write a regex that validates emails like name@domain`,
  `Is 3.14159 more accurate than 22/7?`,
  `The sha256 of the file is listed in checksums.txt`,
  `Version 1.2.3.4 of the firmware fixes the bug`,
  `What's the difference between a JWT and a session cookie?`,
  `My placeholder [KRYPTOS:EMAIL_1] should stay as it is`,
  `Score: 95 / 100, rank 12 of 2200 teams`,
  `Call stack: at Object.<anonymous> (/app/node_modules/pg/lib/client.js:132:17)`,
  `docker run -p 8080:80 -e NODE_ENV=production nginx:1.27`,
  `Price: N4,500,000 for the plot, paid in 3 instalments`,
  `UNN matric number format is 2019/245678`,
  `SELECT * FROM users WHERE created_at > '2026-01-01' LIMIT 100;`,
  `token_type: "Bearer", expires_in: 3600`,
  `The model has 175000000000 parameters`,
  `https://github.com/wheval/kryptos/blob/main/README.md`,
  `Explain what sk_live_ and sk_test_ prefixes mean in Stripe`,
  `background: linear-gradient(90deg, #ff6b6b 0%, #feca57 100%);`,
  `Meeting at 10:30 on 12/15/2026 in room 204`,
  `Coordinates 6.8429, 7.3733 (Nsukka)`,
  `This is a list: 1. apples 2. oranges 3. bananas`,
  `const BUILD_ID = "a1b2c3d4";`,
];
for (const text of clean) add(text);

export const CASES: Case[] = cases;
