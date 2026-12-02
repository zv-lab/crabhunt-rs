import WikiForm from '../../components/WikiForm';
import WikiLayout from '../../components/WikiLayout';
import { useTrans } from '../../lib/i18n';
import type { Person } from '../../lib/mentions';
import { wikiUrl } from '../../lib/wiki';
import type { AttachmentFile } from '../../types/attachment';
import type { Project } from '../../types/project';
import type { PageLink } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    people: Person[];
    page: { slug: string; title: string; body: string };
    files: AttachmentFile[];
}

export default function Edit({ project, manages, pages, people, page, files }: Props) {
    const t = useTrans();
    const url = wikiUrl(project.key, page.slug);

    return (
        <WikiLayout
            project={project}
            manages={manages}
            pages={pages}
            people={people}
            files={files}
            title={t('Edit :title', { title: page.title })}
            current={page.slug}
            canCreate
            crumbs={[{ label: page.title, href: url }, { label: t('Edit') }]}
        >
            <WikiForm
                action={url}
                method="put"
                page={page}
                files={files}
                submitLabel={t('Save page')}
                cancelHref={url}
            />
        </WikiLayout>
    );
}
