const { PGlite } = require("@electric-sql/pglite"),
  assert = require("node:assert/strict"),
  fs = require("fs");
const local = (p) => require(process.cwd() + "/" + p);
async function run() {
  // Exercise the actual multipart handler against disposable Postgres. Never contact live services.
  const RealDate = Date;
  global.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : ["2027-01-05T18:00:00Z"]));
    }
    static now() {
      return RealDate.parse("2027-01-05T18:00:00Z");
    }
  };
  const db = new PGlite();
  await db.exec(`create role authenticated; create schema auth;
create function auth.uid() returns text language sql as $$ select 'returning'::text $$;
create table applicants(id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), user_id text, position text, first_name text, last_name text,email text,grad_year int,phone text,majors text,minors text,career_goals text,linkedin_url text,commitments text,info_session text,available_slots jsonb,resume_path text,unique(user_id,position));
create table coffee_chat_requests(id uuid);
insert into applicants(user_id,position,email) values('returning','junior-associate','qa@example.invalid');`);
  await db.exec(
    fs.readFileSync(
      "supabase/migrations/" +
        fs
          .readdirSync("supabase/migrations")
          .find((x) => x.includes("winter_2027")),
      "utf8",
    ),
  );
  const { ACTIVE_POSITION, OPEN, DEADLINE, CUTOFF, canApplyToPosition } =
    local("lib/positions.ts");
  for (let t of [OPEN - 1, OPEN, DEADLINE, CUTOFF - 1, CUTOFF])
    assert.equal(
      canApplyToPosition(ACTIVE_POSITION, new Date(t)),
      t >= OPEN && t < CUTOFF,
    );
  assert.equal(canApplyToPosition("junior-associate"), false);
  let uploaded, notified, receipt;
  const client = {
    storage: {
      from: () => ({
        upload: async (path, bytes) => {
          uploaded = { path, bytes };
          return { error: null };
        },
      }),
    },
    from(table) {
      assert.equal(table, "applicants");
      let conditions = [],
        insert,
        update;
      return {
        select() {
          return this;
        },
        eq(k, v) {
          conditions.push([k, v]);
          return this;
        },
        insert(row) {
          insert = row;
          return this;
        },
        update(row) {
          update = row;
          return this;
        },
        async maybeSingle() {
          let { rows } = await db.query(
            "select * from applicants where " +
              conditions.map(([k], i) => k + "=$" + (i + 1)).join(" AND "),
            conditions.map((a) => a[1]),
          );
          return { data: rows[0] };
        },
        async single() {
          let keys = Object.keys(insert);
          let { rows } = await db.query(
            "insert into applicants(" +
              keys +
              ") values(" +
              keys.map((_, i) => "$" + (i + 1)) +
              ") returning *",
            Object.values(insert).map((x) =>
              Array.isArray(x) ? JSON.stringify(x) : x,
            ),
          );
          return { data: rows[0] };
        },
        then(resolve, reject) {
          db.query(
            "update applicants set resume_path=$1 where id=$2 and user_id=$3",
            [update.resume_path, ...conditions.map((a) => a[1])],
          ).then(resolve, reject);
        },
      };
    },
  };
  const mock = (p, exports) => {
    const id = require.resolve(p, { paths: [process.cwd()] });
    require.cache[id] = { id, filename: id, loaded: true, exports };
  };
  mock("next/headers", { cookies: () => ({}) });
  for (let [file, mod] of Object.entries({
    "utils/supabase/admin": { createAdminClient: () => client },
    "utils/supabase/server": { createClient: () => client },
    "lib/auth/session": {
      requireApplicant: async () => ({ user: { id: "returning" } }),
    },
    "lib/email/maybe-send-application-received-email": {
      maybeSendApplicationReceivedEmail: async (id) => {
        receipt = id;
        return { dryRun: true };
      },
    },
    "lib/google-apps-script": {
      notifyApplicantCreated: ({ applicant }) => (notified = applicant),
    },
  }))
    mock(process.cwd() + "/" + file + ".ts", mod);
  const { POST } = local("app/api/applicants/route.ts");
  const data = new FormData(),
    slot = "Saturday, January 9th::9:00AM - 10:00AM";
  for (let [key, value] of Object.entries({
    position: ACTIVE_POSITION,
    firstName: "Winter",
    lastName: "Test",
    email: "qa@example.invalid",
    gradYear: "2029",
    phone: "5550100",
    majors: "Business",
    minors: "Statistics",
    linkedinUrl: "https://example.invalid",
    commitments: "QA",
    infoSession: "yes",
    coffeeChat: "Megan Sinaga",
    availableSlots: JSON.stringify([slot]),
  }))
    data.set(key, value);
  data.set(
    "resume",
    new File(["%PDF-1.4\n%%EOF"], "qa.pdf", { type: "application/pdf" }),
  );
  const submit = () =>
    POST(
      new Request("http://localhost/api/applicants", {
        method: "POST",
        body: data,
      }),
    );
  const res = await submit(),
    body = await res.json();
  assert.equal(res.status, 201, JSON.stringify(body));
  assert.equal((await submit()).status, 409);
  const rows = (await db.query("select * from applicants order by created_at"))
    .rows;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].coffee_chat, null);
  assert.equal(rows[1].position, ACTIVE_POSITION);
  assert.equal(rows[1].resume_path, uploaded.path);
  assert(uploaded.bytes.length);
  assert.equal(receipt, rows[1].id);
  assert.equal(notified.position, ACTIVE_POSITION);
  const hydrated = local("lib/applicants/form.ts").hydrateFormFromRow(rows[1]);
  assert.equal(hydrated.coffeeChat, "Megan Sinaga");
  assert(hydrated.selectedSlots.has(slot));
  const { GET } = local("app/api/coffee-chats/[host]/route.ts"),
    hosts = local("lib/officers/directory-members.ts").COFFEE_CHAT_MEMBERS;
  assert.equal(hosts.length, 5);
  const original = Date.now;
  Date.now = () => DEADLINE;
  for (const host of hosts) {
    const ctx = { params: Promise.resolve({ host: host.id }) };
    process.env.NEXT_PUBLIC_COFFEE_CHATS_ENABLED = "false";
    assert.equal((await GET(null, ctx)).status, 403);
    process.env.NEXT_PUBLIC_COFFEE_CHATS_ENABLED = "true";
    const url = (await GET(null, ctx)).headers.get("location");
    assert(url.startsWith("https://calendly.com/"));
    console.log(host.name, url);
  }
  Date.now = original;
  global.Date = RealDate;
  await db.close();
  console.log(
    "PASS migration, multipart POST, Fall isolation, duplicate, resume, availability, coffee answer, receipt hooks, cutoff, lock and five redirects",
  );
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
