import { randomUUID } from 'crypto';
import { EntityManager, ILike } from 'typeorm';
import { ProjectStatus } from '../entities/project_status.entity';

const rowsData = [
    {
        name: 'Draft',
        color_code: '#94A3B8',
        description: 'The project is still in the initial planning stage and has not yet begun.',
        sequence_order: 1,
    },
    {
        name: 'Planned',
        color_code: '#6366F1',
        description: 'The project has been approved and scheduled to proceed.',
        sequence_order: 2,
    },
    {
        name: 'In Progress',
        color_code: '#0EA5E9',
        description: 'The project is actively being worked on by the team',
        sequence_order: 3,
    },
    {
        name: 'On Hold',
        color_code: '#F59E0B',
        description: 'The project has been temporarily halted due to obstacles or a review.',
        sequence_order: 4,
    },
    {
        name: 'Outstanding',
        color_code: '#FEF3C7',
        description:
            'Something that is either unsettled/unpaid (in business and finance) or exceptionally good (in everyday use)..',
        sequence_order: 4,
    },
    {
        name: 'Completed',
        color_code: '#10B981',
        description: 'The project has been completed and has met all deliverables.',
        sequence_order: 5,
    },
    {
        name: 'Cancelled',
        color_code: '#EF4444',
        sequence_order: 6,
        description: 'The project was cancelled and not continued.',
    },
];

export class ProjectStatusSeeder {
    public async seed(manager: EntityManager): Promise<void> {
        const repository = manager.getRepository(ProjectStatus);

        for (const r of rowsData) {
            const existing = await repository.findOne({
                where: { name: ILike(`%${r.name}%`) },
                withDeleted: true,
            });

            if (!existing) {
                const result = repository.create({
                    id: randomUUID(),
                    name: r.name,
                    color_code: r.color_code,
                    description: r.description,
                    sequence_order: r.sequence_order,
                });

                await repository.save(result);
            } else {
                await repository.update(
                    { id: existing.id },
                    {
                        ...existing,
                        name: r.name,
                        color_code: r.color_code,
                        description: r.description,
                        sequence_order: r.sequence_order,
                    },
                );
            }
        }
    }
}

export const projectStatusSeeder = new ProjectStatusSeeder();
