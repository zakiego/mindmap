import { Closing, Desktop, Files, Hero, Keys } from "@/components/landing/sections"
import { SiteFooter } from "@/components/landing/site-footer"
import { SiteHeader } from "@/components/landing/site-header"
import { site } from "@/lib/site"
import "@mindmap/editor/tokens.css"
import "@mindmap/editor/styles.css"
import "../landing.css"

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: site.name,
  description: site.description,
  url: site.url,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Web, macOS, Windows, Linux",
  image: `${site.url}/opengraph-image`,
  author: { "@type": "Person", name: "Zakiego", url: "https://zakiego.com" },
  sameAs: site.repo,
}

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-30 bg-accent text-[14px] font-[510] text-white focus:not-sr-only focus:fixed focus:top-0 focus:left-0 focus:flex focus:h-8 focus:w-full focus:items-center focus:justify-center"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <Keys />
        <Files />
        <Desktop />
        <Closing />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  )
}
