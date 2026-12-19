import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import CreatorFooter from '@/components/CreatorFooter';
import TechLogo, { type LogoName } from '@/components/TechLogo';
import InstallIosButton from '@/components/InstallIosButton';
import HomeDemo from '@/components/home/HomeDemo';
import BrandMark from '@/components/ui/BrandMark';
import { buttonClass } from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/errors';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Work Page ตารางเรียนและงานส่งในที่เดียว',
  description: 'เว็บจัดตารางเรียนและติดตามงานส่งสำหรับนักศึกษา งานทุกชิ้นผูกกับวิชาที่เรียน',
};

const STEPS = [
  { title: 'สร้างตารางเรียน', text: 'เลือกวิชา วัน และเวลา ระบบเตือนให้ถ้าเวลาทับกับวิชาอื่น' },
  { title: 'แตะวิชาเพื่อจดงาน', text: 'ใส่ชื่องานกับวันส่ง งานจะอยู่กับวิชานั้นเสมอ ไม่ต้องจำว่าเป็นของวิชาไหน' },
  { title: 'บันทึกเมื่อส่งแล้ว', text: 'กรอบแดงคือยังไม่ส่ง กรอบเขียวคือส่งแล้ว กระดิ่งรวมงานที่ใกล้หรือเลยกำหนดไว้ให้' },
];

const TECH: { group: string; items: { logo: LogoName; name: string; role: string; href: string }[] }[] = [
  {
    group: 'หน้าเว็บ',
    items: [
      { logo: 'nextjs', name: 'Next.js', role: 'โครงของเว็บ ทั้งหน้าจอและ API', href: 'https://nextjs.org' },
      { logo: 'react', name: 'React', role: 'ส่วนที่ผู้ใช้กดและโต้ตอบ', href: 'https://react.dev' },
      { logo: 'typescript', name: 'TypeScript', role: 'ภาษาที่ใช้เขียนทั้งโปรเจค', href: 'https://www.typescriptlang.org' },
      { logo: 'tailwind', name: 'Tailwind CSS', role: 'สี ระยะ และการจัดวาง', href: 'https://tailwindcss.com' },
    ],
  },
  {
    group: 'ข้อมูล',
    items: [
      { logo: 'supabase', name: 'Supabase', role: 'ฐานข้อมูลและที่เก็บรูปโปรไฟล์', href: 'https://supabase.com' },
      { logo: 'postgresql', name: 'PostgreSQL', role: 'เก็บตารางเรียนและงาน', href: 'https://www.postgresql.org' },
      { logo: 'zod', name: 'Zod', role: 'ตรวจข้อมูลทุกตัวก่อนบันทึก', href: 'https://zod.dev' },
    ],
  },
  {
    group: 'เผยแพร่',
    items: [
      { logo: 'vercel', name: 'Vercel', role: 'เปิดเว็บให้ใช้งานออนไลน์', href: 'https://vercel.com' },
      { logo: 'github', name: 'GitHub', role: 'ซอร์สโค้ดของเว็บนี้', href: 'https://github.com/ArtWarakorn/workpage' },
    ],
  },
];

/** หน้านี้เปิดดูได้แม้ฐานข้อมูลล่ม จึงถือว่าไม่ได้ login เมื่อตรวจไม่ได้ */
async function isLoggedIn(): Promise<boolean> {
  try {
    return (await getSession()) !== null;
  } catch (err) {
    console.error(JSON.stringify({ page: 'home', message: getErrorMessage(err) }));
    return false;
  }
}

export default async function HomePage() {
  // ต้องอยู่นอก try/catch ให้ Next รู้ว่าหน้านี้ prerender ไม่ได้
  await connection();
  const loggedIn = await isLoggedIn();

  const mainAction = loggedIn ? (
    <Link href="/dashboard" className={buttonClass()}>
      ไปที่ตารางเรียน
    </Link>
  ) : (
    <Link href="/register" className={buttonClass()}>
      สมัครสมาชิก
    </Link>
  );

  return (
    <div className="flex min-h-dvh animate-page flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-sunken pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-5 short:min-h-13">
          <Link href="/" className="flex min-h-11 items-center gap-3 rounded-md">
            <BrandMark />
            <span className="font-bold whitespace-nowrap">Work Page</span>
          </Link>
          <Link
            href={loggedIn ? '/dashboard' : '/login'}
            className={buttonClass('secondary', 'whitespace-nowrap')}
          >
            {loggedIn ? 'ตารางเรียน' : 'เข้าสู่ระบบ'}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5">
        <div className="grid items-center gap-10 py-12 desk:grid-cols-[5fr_6fr] desk:gap-14 desk:py-20">
          <div>
            <h1 className="text-4xl leading-tight font-bold tracking-tight text-balance desk:text-5xl desk:leading-tight">
              งานทุกชิ้นรู้ว่าเป็นของวิชาไหน
            </h1>
            <p className="mt-4 max-w-prose text-lg text-mist">
              Work Page เป็นเว็บจัดตารางเรียนและติดตามงานส่งสำหรับนักศึกษา เริ่มจากตารางเรียนของคุณ
              แล้วแตะวิชาเพื่อจดงานที่ต้องส่ง
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2">
              {mainAction}
              <InstallIosButton />
              <a href="#tech" className={buttonClass('quiet')}>
                พัฒนาด้วยอะไร
              </a>
            </div>
          </div>
          <HomeDemo />
        </div>

        <section className="border-t border-line py-12 desk:py-16" aria-labelledby="steps">
          <h2 id="steps" className="text-2xl font-bold desk:text-3xl">
            ใช้งานอย่างไร
          </h2>
          <ol className="mt-7 grid gap-8 desk:grid-cols-3 desk:gap-10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-blue font-bold text-ink"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg leading-9 font-bold">{step.title}</h3>
                  <p className="text-mist">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="tech" className="scroll-mt-20 border-t border-line py-12 desk:py-16" aria-labelledby="tech-title">
          <h2 id="tech-title" className="text-2xl font-bold desk:text-3xl">
            พัฒนาด้วย
          </h2>
          <div className="mt-4 flex flex-col divide-y divide-line">
            {TECH.map(({ group, items }) => (
              <div key={group} className="grid gap-2 py-6 desk:grid-cols-[9rem_1fr]">
                <h3 className="font-bold text-sky desk:leading-[4.25rem]">{group}</h3>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {items.map((item) => (
                    <li key={item.name}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group -mx-3 flex min-h-17 items-center gap-4 rounded-xl px-3 transition-colors hover:bg-raised"
                      >
                        <TechLogo name={item.logo} />
                        <span className="min-w-0">
                          <span className="block font-semibold group-hover:text-sky">{item.name}</span>
                          <span className="block text-sm text-mist">{item.role}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-sm text-mist">ชื่อและโลโก้เป็นเครื่องหมายการค้าของเจ้าของแต่ละราย</p>
        </section>
      </main>

      <CreatorFooter />
    </div>
  );
}
