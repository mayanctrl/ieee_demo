import type { ReactNode } from "react";
import { FaGithub, FaLinkedin, FaInstagram, FaEnvelope } from "react-icons/fa";

type SocialLink = { letter: string; label: string; href: string; icon: ReactNode };

const links: SocialLink[] = [
  { letter: "I", label: "GitHub", href: "https://github.com/yashy09k", icon: <FaGithub /> },
  { letter: "E", label: "LinkedIn", href: "https://www.linkedin.com/company/ieee-computer-society-s-b-jain-sbc/home/", icon: <FaLinkedin /> },
  { letter: "E", label: "Instagram", href: "https://www.instagram.com/ieeecssbjain/", icon: <FaInstagram /> },
  { letter: "E", label: "Email", href: "mailto:ieeecs@sbjit.edu.in", icon: <FaEnvelope /> },
];

export default function SocialFlipButton() {
  return (
    <div className="inline-flex gap-3 rounded-2xl border border-line bg-background p-4">
      {links.map((l) => (
        <div key={l.label} className="group relative">
          <span className="pointer-events-none absolute -top-11 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#FFD400] px-3 py-1.5 text-xs font-semibold text-black opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            {l.label}
            <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#FFD400]" />
          </span>

          <a
            href={l.href}
            target={l.href.startsWith("mailto:") ? undefined : "_blank"}
            rel="noopener noreferrer"
            aria-label={l.label}
            className="block h-16 w-16 [perspective:600px]"
          >
            <span className="relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
              <span className="absolute inset-0 flex items-center justify-center rounded-lg border border-line bg-surface text-lg font-extrabold text-ink [backface-visibility:hidden]">
                {l.letter}
              </span>
              <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-ink text-3xl text-background [backface-visibility:hidden] [transform:rotateY(180deg)]">
                {l.icon}
              </span>
            </span>
          </a>
        </div>
      ))}
    </div>
  );
}