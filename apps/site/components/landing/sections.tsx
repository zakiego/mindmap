import { AppleLogo, ArrowsLeftRight, FileText, FloppyDisk, LinuxLogo, WindowsLogo } from "@phosphor-icons/react/ssr"
import type { Icon } from "@phosphor-icons/react"
import { Button } from "@ui-sdk/react/button"
import { site } from "@/lib/site"
import { KeysStage } from "./keys-stage"

const CONTAINER = "mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8"
const PRIMARY =
  "inline-flex items-center rounded-full bg-invert font-[510] text-ink transition-[background-color,scale] duration-150 hover:bg-white active:scale-[0.97]"
const SECONDARY =
  "inline-flex items-center rounded-full font-[510] text-fg shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] transition-[background-color,scale] duration-150 hover:bg-white/[0.06] active:scale-[0.97]"
const SMALL = "h-8 px-3 text-[13px]"
const LARGE = "h-11 px-5 text-[16px]"
const SECTION_TITLE = "text-[clamp(1.75rem,1.2rem+2.2vw,3rem)] leading-[1.1] font-[510] tracking-[-0.022em] text-balance"
const CARD =
  "group flex flex-col gap-2 rounded-xl border border-line bg-panel p-5 transition-colors duration-150 hover:border-line-2 hover:bg-[#141516]"

export function Hero() {
  return (
    <section aria-labelledby="hero" className={`${CONTAINER} pt-12 pb-24 text-center md:pt-20 md:pb-32`}>
      <p className="enter mb-5 flex h-[26px] w-fit items-center gap-1.5 rounded-full bg-white/[0.04] pr-[11px] pl-[9px] text-[12px] font-[510] text-[#d0d6e0] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] mx-auto">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[#e2b340] shadow-[0_0_0_3px_rgb(226_179_64/0.16)]" />
        Experimental
      </p>
      <h1
        id="hero"
        className="mx-auto max-w-[16ch] text-[clamp(2.375rem,1.4rem+4vw,4rem)] leading-[1.05] font-[510] tracking-[-0.022em] text-balance"
      >
        <span className="enter-blur inline-block">A mindmap</span>{" "}
        <span className="enter-blur inline-block [--delay:40ms]">you build</span>{" "}
        <span className="enter-blur inline-block [--delay:80ms]">with your keyboard</span>
      </h1>
      <p className="enter mx-auto mt-5 max-w-[480px] text-[15px] leading-6 text-pretty text-muted [--delay:200ms] md:text-[17px] md:leading-[27px]">
        Free and open source, on the web and your desktop
      </p>
      <div className="enter mt-8 flex flex-wrap justify-center gap-3 [--delay:260ms]">
        <Button render={<a href="/docs" />} className={`${PRIMARY} ${SMALL}`}>
          Read the docs
        </Button>
        <Button render={<a href={site.app} />} className={`${SECONDARY} ${SMALL}`}>
          Open the app
        </Button>
      </div>
      <KeysStage />
    </section>
  )
}

const KEYS: { key: string; title: string; text: string }[] = [
  { key: "Tab", title: "Add a branch", text: "Under the idea you're on, and you're already typing in it." },
  { key: "Enter", title: "Add the next idea", text: "Next to the one you're on, at the same level." },
  { key: "← →", title: "Move between ideas", text: "The arrows go to the nearest idea in that direction." },
  { key: "Space", title: "Fold a branch", text: "Hide what you're done with. Space again brings it back." },
]

export function Keys() {
  return (
    <section aria-labelledby="keys" className="border-t border-white/[0.08]">
      <div className={`${CONTAINER} py-24 md:py-32`}>
        <h2 id="keys" className={SECTION_TITLE}>
          One key per move. <span className="text-muted">The rest stays out of the way.</span>
        </h2>
        <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {KEYS.map(({ key, title, text }) => (
            <li key={key}>
              <a href="/docs/keys" className={`${CARD} h-full`}>
                <kbd className="w-fit rounded-md border border-line-2 bg-ink px-2.5 py-1 font-sans text-[13px] text-fg-2">{key}</kbd>
                <span className="mt-3 text-[17px] font-[510]">{title}</span>
                <span className="text-[15px] leading-6 text-muted">{text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const FILES: { icon: Icon; title: string; text: string; href: string }[] = [
  { icon: FloppyDisk, title: "It saves itself", text: "Every change lands in your browser or on your disk. No account.", href: "/docs/files" },
  { icon: FileText, title: "Plain JSON files", text: "A .mindmap file is readable JSON that diffs well in git.", href: "/docs/files#the-mindmap-file" },
  { icon: ArrowsLeftRight, title: "Web or desktop", text: "Export a map from one and import it in the other.", href: "/docs/files#export-and-import" },
]

export function Files() {
  return (
    <section aria-labelledby="files" className="border-t border-white/[0.08]">
      <div className={`${CONTAINER} py-24 md:py-32`}>
        <h2 id="files" className={SECTION_TITLE}>
          Your maps stay yours. <span className="text-muted">They never leave your device.</span>
        </h2>
        <ul className="mt-12 grid gap-3 md:grid-cols-3">
          {FILES.map(({ icon: IconComponent, title, text, href }) => (
            <li key={title}>
              <a href={href} className={`${CARD} h-full`}>
                <IconComponent weight="fill" aria-hidden="true" className="size-5 text-muted" />
                <span className="mt-3 text-[17px] font-[510]">{title}</span>
                <span className="text-[15px] leading-6 text-muted">{text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const PLATFORMS: { icon: Icon; label: string }[] = [
  { icon: AppleLogo, label: "macOS" },
  { icon: WindowsLogo, label: "Windows" },
  { icon: LinuxLogo, label: "Linux" },
]

export function Desktop() {
  return (
    <section aria-labelledby="desktop" className="border-t border-white/[0.08]">
      <div className={`${CONTAINER} grid items-center gap-8 py-24 md:grid-cols-2 md:py-32`}>
        <div>
          <h2 id="desktop" className={SECTION_TITLE}>
            On your desktop too
          </h2>
          <p className="mt-4 max-w-[440px] text-[15px] leading-6 text-muted">
            The same editor in its own window, with your maps as .mindmap files on your disk.{" "}
            <a href="/docs/desktop" className="text-fg-2 transition-colors duration-100 hover:text-fg">
              How to install it →
            </a>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          {PLATFORMS.map(({ icon: IconComponent, label }) => (
            <Button key={label} render={<a href={`${site.repo}/releases/latest`} />} className={`${SECONDARY} ${SMALL} gap-1.5 pl-2.5`}>
              <IconComponent weight="fill" aria-hidden="true" className="size-[15px]" />
              {label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Closing() {
  return (
    <section aria-labelledby="closing" className="border-t border-white/[0.08]">
      <div className={`${CONTAINER} flex flex-col items-center py-24 text-center md:py-32`}>
        <h2 id="closing" className="text-[clamp(2rem,1.2rem+3.4vw,4rem)] leading-[1.05] font-[510] tracking-[-0.022em] text-balance">
          Start your first map
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button render={<a href="/docs" />} className={`${PRIMARY} ${LARGE}`}>
            Read the docs
          </Button>
          <Button render={<a href={site.app} />} className={`${SECONDARY} ${LARGE}`}>
            Open the app
          </Button>
        </div>
      </div>
    </section>
  )
}
