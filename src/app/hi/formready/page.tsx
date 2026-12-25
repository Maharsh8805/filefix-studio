import { KindArt } from '@/components/art/kind-art';
import { LanguageLink } from '@/components/layout/language-link';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { Signboard } from '@/components/layout/signboard';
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
      <Signboard
        title={h1}
        lead={description}
        above={<LanguageLink to="en" href={MODES.formready.homeUrl} />}
        art={<KindArt kind="form" />}
      />
      <div>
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
