import Link from "next/link";

/** Links between pages of the same kind. */
export default function Tabs({ label, tabs }: { label: string; tabs: { href: string; text: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-8 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.current ? "page" : undefined}
          className={`rounded-lg border px-3 py-1.5 font-semibold ${
            tab.current ? "border-seadeep bg-seadeep text-white" : "border-seadeep/40 bg-white hover:bg-foam"
          }`}
        >
          {tab.text}
        </Link>
      ))}
    </nav>
  );
}
