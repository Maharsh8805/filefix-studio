import { ArrowRight, ChevronDown, Menu as MenuIcon, Moon, Search, Sun } from 'lucide-react';
import Link from 'next/link';
import { KindArt } from '@/components/art/kind-art';
import { ToolGlyph } from '@/components/tool-shell/tool-icon';
import { MODES, type ModeId } from '@/config/site';
import { SITE_LINKS, TOOLS_PATH, getMenus, getNavLinks, type Menu } from '@/lib/navigation';
import { toolPath } from '@/tools/registry';
import { Awning } from './awning';
import { MenuPanel } from './menu-panel';
import { ModeToggle } from './mode-toggle';
import { ThemeToggle } from './theme-toggle';

const item =
  'flex h-11 items-center gap-1 rounded-lg px-2.5 text-[1.05rem] font-semibold hover:bg-primary-soft xl:px-3';
const iconButton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-primary-soft';

function Logo({ mode }: { mode: ModeId }) {
  const { name, homeUrl } = MODES[mode];
  return (
    <Link
      href={homeUrl}
      className="flex shrink-0 items-center gap-2 font-sign text-[1.4rem] leading-none text-primary min-[360px]:text-[1.6rem]"
    >
      <svg aria-hidden viewBox="0 0 32 32" className="size-8 min-[360px]:size-9">
        <path
          fill="currentColor"
          d="M6 2h14l8 8v18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
        />
        <path
          className="stroke-primary-foreground"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m10 18 4.5 4.5L22 14"
        />
      </svg>
      {name}
    </Link>
  );
}

function ToolLinks({ menu, className }: { menu: Menu; className: string }) {
  return (
    <ul className={className}>
      {menu.tools.map((tool) => (
        <li key={tool.id}>
          <Link
            href={toolPath(tool)}
            className="group flex min-h-12 items-center gap-3 text-lg leading-tight font-semibold"
          >
            <ToolGlyph id={tool.id} className="size-5 shrink-0" />
            <span className="decoration-2 underline-offset-4 group-hover:underline">
              {tool.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const AllLink = ({ all }: { all: Menu['all'] }) => (
  <Link
    href={all.href}
    className="inline-flex min-h-11 items-center gap-2 text-lg font-bold underline underline-offset-4"
  >
    {all.label} <ArrowRight aria-hidden className="size-5" />
  </Link>
);

/** On wide screens, each kind of file opens a painted poster of its tools. */
function WideMenu({ menu }: { menu: Menu }) {
  const [only] = menu.tools;
  if (menu.tools.length === 1 && only) {
    return (
      <Link href={toolPath(only)} className={item}>
        {menu.label}
      </Link>
    );
  }
  const id = `menu-${menu.id}`;
  return (
    <>
      <button type="button" popoverTarget={id} className={item}>
        {menu.label}
        <ChevronDown aria-hidden className="size-4 in-[:has(>:popover-open)]:rotate-180" />
      </button>
      <MenuPanel
        id={id}
        data-kind={menu.kind}
        className="fixed inset-x-0 top-23 bottom-auto mx-auto max-h-[calc(100dvh-7rem)] w-[min(72rem,calc(100vw-1rem))] overflow-y-auto rounded-3xl border-4 border-paper p-8 panel shadow-2xl transition duration-150 starting:open:-translate-y-2 starting:open:opacity-0"
      >
        <div className="grid grid-cols-[13rem_minmax(0,1fr)] items-center gap-x-10">
          <div>
            <p className="painted text-5xl">{menu.label}</p>
            <KindArt kind={menu.kind} className="mt-4 w-48" />
          </div>
          <div>
            <ToolLinks menu={menu} className="grid grid-cols-2 gap-x-8 xl:grid-cols-3" />
            <div className="mt-4 border-t-2 border-current/20 pt-3">
              <AllLink all={menu.all} />
            </div>
          </div>
        </div>
      </MenuPanel>
    </>
  );
}

/** On narrow screens, one button opens everything. */
function NarrowMenu({ mode, menus }: { mode: ModeId; menus: Menu[] }) {
  return (
    <>
      <button
        type="button"
        popoverTarget="menu"
        className="ml-1 inline-flex h-11 shrink-0 press items-center gap-2 rounded-xl bg-primary px-3 font-bold text-primary-foreground lg:hidden"
      >
        <MenuIcon aria-hidden className="size-5" />
        <span className="max-[399px]:sr-only">Menu</span>
      </button>
      <MenuPanel
        id="menu"
        className="fixed inset-x-0 top-16 bottom-0 h-auto w-full overflow-y-auto overscroll-contain bg-background px-4 py-5 text-foreground"
      >
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <ModeToggle mode={mode} />
            <Theme />
          </div>
          <nav aria-label="Tools" className="mt-5 space-y-3">
            {menus.map((menu) =>
              menu.tools.length === 1 ? (
                <Link
                  key={menu.id}
                  href={toolPath(menu.tools[0]!)}
                  data-kind={menu.kind}
                  className="flex min-h-16 items-center justify-between rounded-2xl px-4 panel"
                >
                  <span className="painted text-3xl">{menu.label}</span>
                  <ArrowRight aria-hidden className="size-6" />
                </Link>
              ) : (
                <details
                  key={menu.id}
                  name="menu"
                  data-kind={menu.kind}
                  className="group/kind rounded-2xl panel"
                >
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
                    <span className="painted text-3xl">{menu.label}</span>
                    <span className="ml-auto font-semibold whitespace-nowrap">
                      {menu.tools.length}
                      <span className="max-[359px]:sr-only"> tools</span>
                    </span>
                    <ChevronDown aria-hidden className="size-6 group-open/kind:rotate-180" />
                  </summary>
                  <div className="px-4 pb-4">
                    <ToolLinks menu={menu} className="grid gap-x-6 min-[420px]:grid-cols-2" />
                    <AllLink all={menu.all} />
                  </div>
                </details>
              ),
            )}
          </nav>
          <ul className="mt-5 grid grid-cols-2 gap-x-6">
            {[...getNavLinks(mode), ...SITE_LINKS.filter(({ href }) => href !== '/guides')].map(
              (link) => (
                <li key={link.href} className="border-b">
                  <Link href={link.href} className="flex min-h-12 items-center text-lg font-bold">
                    {link.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      </MenuPanel>
    </>
  );
}

const Theme = () => (
  <ThemeToggle>
    <Moon aria-hidden className="size-5 dark:hidden" />
    <Sun aria-hidden className="hidden size-5 dark:block" />
  </ThemeToggle>
);

/** Stays at the top while the page scrolls, with the awning hanging below it. */
export function Header({ mode }: { mode: ModeId }) {
  const menus = getMenus(mode);
  return (
    <header className="z-40 bg-paper [@media(min-height:30rem)]:sticky [@media(min-height:30rem)]:top-0">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-x-1 px-4">
        <Logo mode={mode} />
        <nav aria-label="Tools" className="ml-3 hidden lg:block">
          <ul className="flex">
            {menus.map((menu) => (
              <li key={menu.id}>
                <WideMenu menu={menu} />
              </li>
            ))}
            {getNavLinks(mode).map((link, index) => (
              <li key={link.href} className={index > 0 ? 'hidden xl:block' : undefined}>
                <Link href={link.href} className={item}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden sm:block">
          <ModeToggle mode={mode} />
        </div>
        <Link
          href={TOOLS_PATH}
          aria-label="Find a tool"
          className={`${iconButton} ml-auto sm:ml-1`}
        >
          <Search aria-hidden className="size-5" />
        </Link>
        <div className="hidden lg:block">
          <Theme />
        </div>
        <NarrowMenu mode={mode} menus={menus} />
      </div>
      <Awning />
    </header>
  );
}
