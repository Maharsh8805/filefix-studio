import Link from 'next/link';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
import { RelatedTools } from '@/components/seo/related-tools';
import { IMAGE_LIMITS } from '@/config/limits';
import { MODES } from '@/config/site';
import { toolContent } from '@/content/tools';
import { webApplicationJsonLd, type Crumb } from '@/lib/json-ld';
import { CATEGORIES, isCategory, toolPath, type ToolPageEntry } from '@/tools/registry';
import type { Engine } from '@/tools/types';
import { ToolWorkspace } from './tool-workspace';

/** Shown in the upload area. Each engine joins as its milestone is built. */
const UPLOAD_INFO: Partial<Record<Engine, { formats: string; maxFileMB: number }>> = {
  image: { formats: 'JPG, PNG, WEBP, AVIF or HEIC', maxFileMB: IMAGE_LIMITS.high.maxFileMB },
};

function crumbsFor({ tool, variant, path }: ToolPageEntry): Crumb[] {
  const crumbs: Crumb[] = [{ name: MODES[tool.mode].name, path: MODES[tool.mode].homeUrl }];
  if (isCategory(tool.category)) {
    crumbs.push({ name: CATEGORIES[tool.category].name, path: `/${tool.category}` });
  }
  crumbs.push({ name: tool.name, path: toolPath(tool) });
  if (variant) crumbs.push({ name: variant.seo.title, path });
  return crumbs;
}

export async function ToolPage({ entry }: { entry: ToolPageEntry }) {
  const { tool, variant, path } = entry;
  const seo = variant?.seo ?? tool.seo;
  const content = await toolContent[variant ? `${tool.id}/${variant.slug}` : tool.id]?.();
  const Copy = content?.default;
  const upload = UPLOAD_INFO[tool.engine];
  const otherSizes = (tool.variants ?? []).filter((other) => other !== variant);

  return (
    <article>
      <JsonLd data={webApplicationJsonLd({ name: seo.h1, description: seo.description, path })} />
      <Breadcrumbs crumbs={crumbsFor(entry)} />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{seo.h1}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
      <div className="mt-8">
        {tool.status !== 'hidden' && upload ? (
          <ToolWorkspace
            toolId={tool.id}
            accepts={tool.accepts}
            multiple={tool.multiple}
            presetSettings={variant?.presetSettings}
            {...upload}
          />
        ) : (
          <p className="rounded-xl border bg-surface p-8 text-center font-medium">
            Preview only: this tool hasn&apos;t been built yet.
          </p>
        )}
      </div>
      <div className="mt-4">
        <PrivacyLine />
      </div>
      {Copy && (
        <div className="max-w-prose">
          <Copy />
        </div>
      )}
      {otherSizes.length > 0 && (
        <section aria-labelledby="sizes" className="mt-10">
          <h2 id="sizes" className="text-2xl font-bold">
            Common sizes
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6">
            {otherSizes.map((other) => (
              <li key={other.slug}>
                <Link
                  href={toolPath(tool, other)}
                  className="inline-block py-2 font-medium text-primary underline"
                >
                  {other.seo.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <FaqSection faqs={content?.faqs ?? []} />
      <RelatedTools tool={tool} />
    </article>
  );
}
