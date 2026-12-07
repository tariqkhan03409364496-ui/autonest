import Link from "next/link";
import { Container } from "@/components/ui/container";

/** Navy title band at the top of inner pages. */
export function PageHeader({
  title,
  description,
  breadcrumb,
}: {
  title: string;
  description?: string;
  breadcrumb?: { label: string; href?: string }[];
}) {
  return (
    <div className="bg-navy-900 text-white">
      <Container className="py-10 sm:py-14">
        {breadcrumb && (
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-400">
              <li>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              {breadcrumb.map((item) => (
                <li key={item.label} className="flex items-center gap-1.5">
                  <span aria-hidden>/</span>
                  {item.href ? (
                    <Link href={item.href} className="hover:text-white">
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-slate-200">
                      {item.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-300">{description}</p>}
      </Container>
    </div>
  );
}
