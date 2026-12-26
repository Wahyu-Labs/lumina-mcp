import { useTranslation, Trans } from 'react-i18next'


export function TestingDocs() {
  const { t } = useTranslation()

  return (
    <>
      <div className="mb-8">
        <span className="text-accent font-semibold tracking-wider text-sm uppercase">{t('docs.testing.badge', 'TESTING')}</span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{t('docs.testing.title')}</h1>
        <p className="text-xl text-muted-foreground mt-4">
          <Trans i18nKey="docs.testing.subtitle" components={[<strong key="0" />]} />
        </p>
        <div className="mt-5 p-4 rounded-xl border border-blue-500/30 bg-blue-500/5">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-blue-500/15 text-blue-500 border border-blue-500/30">v1.7.0</span>
            <h4 className="font-bold text-sm text-foreground m-0">{t('docs.testing.release170Title')}</h4>
          </div>
          <p className="text-xs md:text-sm text-muted-foreground m-0">
            {t('docs.testing.release170Desc')}
          </p>
        </div>
      </div>

      <h2>{t('docs.testing.setupTitle')}</h2>
      <p>
        {t('docs.testing.setupDesc', 'The testing module works completely locally, leveraging the Large Language Model to interpret code context and generate comprehensive unit tests.')}
      </p>

      <hr className="my-10 border-border" />

      <h2>{t('docs.testing.toolsTitle')}</h2>
      <p>{t('docs.testing.toolsDesc')}</p>

      <div className="space-y-6 mt-6">
        <div className="p-5 border border-border rounded-xl bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <h3 className="font-mono text-base md:text-lg text-accent m-0">generate_qa_test_report</h3>
            <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-muted border border-border self-start sm:self-auto">{t('docs.testing.tools.t1Badge')}</span>
          </div>
          <p className="text-xs md:text-sm text-muted-foreground m-0">
            {t('docs.testing.tools.t1Desc')}
          </p>
        </div>
      </div>

      <hr className="my-10 border-border" />

      <h2>{t('docs.testing.promptsTitle')}</h2>
      <p>
        {t('docs.testing.promptsDesc')}
      </p>

      <div className="space-y-6 mt-6">
        
        {/* Prompt 1 */}
        <div className="p-6 border border-border rounded-xl bg-card">
          <h3 className="font-mono text-lg text-blue-500 m-0 mb-2">/create-unit-test</h3>
          <p className="text-xs md:text-sm text-muted-foreground mb-4">
            {t('docs.testing.prompts.p1Desc', 'Generate high-quality unit tests covering happy path, negative path, and edge cases with >80% coverage for any programming language.')}
          </p>
          <span className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-2">{t('docs.testing.prompts.exampleUsage')}</span>
          <div className="bg-muted p-3 rounded-lg font-mono text-sm border border-border/50 text-foreground overflow-x-auto">
            /create-unit-test "Write unit tests for the login controller."
          </div>
        </div>

        {/* Prompt 2 */}
        <div className="p-6 border border-border rounded-xl bg-card">
          <h3 className="font-mono text-lg text-blue-500 m-0 mb-2">/create-e2e-test</h3>
          <p className="text-xs md:text-sm text-muted-foreground mb-4">
            {t('docs.testing.prompts.p2Desc', 'Generates comprehensive, production-grade end-to-end (E2E) tests covering user flows, happy path, negative path, and UI stability.')}
          </p>
          <span className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-2">{t('docs.testing.prompts.exampleUsage')}</span>
          <div className="bg-muted p-3 rounded-lg font-mono text-sm border border-border/50 text-foreground overflow-x-auto">
            /create-e2e-test "Write e2e tests for the user registration flow."
          </div>
        </div>

        {/* Prompt 3 */}
        <div className="p-6 border border-border rounded-xl bg-card">
          <h3 className="font-mono text-lg text-blue-500 m-0 mb-2">/create-integration-test</h3>
          <p className="text-xs md:text-sm text-muted-foreground mb-4">
            {t('docs.testing.prompts.p3Desc', 'Generates integration tests leveraging real environments, API dependencies, and Testcontainers (e.g., MySQL, PostgreSQL) for robust verification.')}
          </p>
          <span className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-2">{t('docs.testing.prompts.exampleUsage')}</span>
          <div className="bg-muted p-3 rounded-lg font-mono text-sm border border-border/50 text-foreground overflow-x-auto">
            /create-integration-test "Create integration tests for the PostgreSQL controller using Testcontainers."
          </div>
        </div>

        {/* Prompt 4 */}
        <div className="p-6 border border-border rounded-xl bg-card">
          <h3 className="font-mono text-lg text-blue-500 m-0 mb-2">/browser-qa-test</h3>
          <p className="text-xs md:text-sm text-muted-foreground mb-4">
            {t('docs.testing.prompts.p4Desc')}
          </p>
          <span className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-2">{t('docs.testing.prompts.exampleUsage')}</span>
          <div className="bg-muted p-3 rounded-lg font-mono text-sm border border-border/50 text-foreground overflow-x-auto">
            /browser-qa-test "{t('docs.testing.prompts.p4Query')}"
          </div>
        </div>

      </div>
    </>
  )
}
