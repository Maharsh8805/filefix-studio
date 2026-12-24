import { LanguageLink } from '@/components/layout/language-link';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { HindiToolList } from '@/components/tool-shell/hindi-tool-list';
import { MODES } from '@/config/site';
import { HINDI_HOME } from '@/content/hi';
import Intro from '@/content/hi/home.mdx';
import { HINDI } from '@/content/hi/site';
import { buildMetadata, translations } from '@/lib/metadata';

export const metadata = buildMetadata({
  ...HINDI_HOME.seo,
  path: HINDI_HOME.path,
  languages: translations(MODES.formready.homeUrl),
});

export default function HindiHomePage() {
  const { h1, description } = HINDI_HOME.seo;
  return (
    <>
      <LanguageLink to="en" href={MODES.formready.homeUrl} />
      <h1 className="max-w-3xl text-3xl leading-snug font-bold sm:text-4xl sm:leading-snug">
        {h1}
      </h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{description}</p>
      <div className="mt-8">
        <HindiToolList />
      </div>
      <div className="mt-8">
        <PrivacyLine text={HINDI.privacy} />
      </div>
      <div className="max-w-prose">
        <Intro />
      </div>
    </>
  );
}
