import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    OneToMany,
    Index,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Project } from './project.entity';
import { WorkspaceMember } from './workspace_members.entity';

@Entity({ name: SCHEMA_NAMES.WORKSPACES })
export class Workspace extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 150, nullable: false })
    name!: string;

    @Index('idx_workspaces_slug')
    @Column({ type: 'varchar', length: 150 })
    slug!: string;

    @Column({ name: 'logo_url', type: 'text', nullable: true })
    logo_url!: string | null;

    @OneToMany(() => WorkspaceMember, (wm) => wm.workspace)
    members!: Relation<WorkspaceMember>[];

    @OneToMany(() => Project, (p) => p.workspace)
    projects!: Relation<Project>[];
}
