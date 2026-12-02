import WikiForm from '../../components/WikiForm';
import WikiLayout from '../../components/WikiLayout';
import { useTrans } from '../../lib/i18n';
import type { Person } from '../../lib/mentions';
import { wikiUrl } from '../../lib/wiki';
import type { Project } from '../../types/project';
import type { PageLink } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    people: Person[];
    draft: { slug: string; title: string };
}

export default function Create({ project, manages, pages, people, draft }: Props) {
    const t = useTrans();

    return (
        <WikiLayout
            project={project}
            manages={manages}
            pages={pages}
            people={people}
            title={t('New page')}
            canCreate
            crumbs={[{ label: t('New page') }]}
        >
            <WikiForm
                action={wikiUrl(project.key)}
                method="post"
                draft={draft}
                submitLabel={t('Create page')}
                cancelHref={wikiUrl(project.key)}
            />
        </WikiLayout>
    );
}
