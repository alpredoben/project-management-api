import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    Index,
    Relation,
} from 'typeorm';
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { AuditBaseEntity } from './base.entity';
import { Project } from './project.entity';
import { Role } from './role.entity';

@Entity({ name: SCHEMA_NAMES.PROJECT_MEMBERS })
@Index('uq_project_members_active', ['project_id', 'user_id'], {
    unique: true,
    where: '"deleted_at" IS NULL',
})
@Index('idx_project_members_user_active', ['user_id', 'project_id'], {
    where: '"deleted_at" IS NULL',
})
export class ProjectMember extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'project_id', type: 'uuid' })
    project_id!: string;

    @Column({ name: 'user_id', type: 'uuid' })
    user_id!: string;

    // Hak akses di level project (role ber-scope 'project'); NULL = member biasa
    @Column({ name: 'role_id', type: 'uuid', nullable: true })
    role_id!: string | null;

    @Column({ type: 'boolean', default: false, nullable: true })
    person_in_charge!: boolean;

    @ManyToOne(() => Project, (p) => p.members, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'project_id' })
    project!: Relation<Project>;

    @ManyToOne(() => User, (u) => u.project_memberships, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User>;

    @ManyToOne(() => Role, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'role_id' })
    role!: Relation<Role> | null;
}
