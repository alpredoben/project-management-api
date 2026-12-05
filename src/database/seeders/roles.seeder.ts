import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';
import { Role } from '../entities/role.entity';
import { createSlug } from '../../shared/utils/helper';

const ROLES = [
    { name: 'Super Admin', scope: 'global' },
    { name: 'Owner', scope: 'workspace' },
    { name: 'Member', scope: 'project' },
] as const;

export class RolesSeeder {
    public async seed(manager: EntityManager): Promise<void> {
        const repository = manager.getRepository(Role);

        for (const r of ROLES) {
            const existing = await repository.findOne({
                where: { slug: createSlug(r.name) },
                withDeleted: true,
            });

            if (!existing) {
                const role = repository.create({
                    id: randomUUID(),
                    name: r.name,
                    slug: createSlug(r.name),
                    scope: r.scope,
                });

                await repository.save(role);
            } else {
                await repository.update(
                    { id: existing.id },
                    {
                        ...existing,
                        name: r.name,
                        slug: createSlug(r.name),
                        scope: r.scope,
                    },
                );
            }
        }
    }
}

export const rolesSeeder = new RolesSeeder();
