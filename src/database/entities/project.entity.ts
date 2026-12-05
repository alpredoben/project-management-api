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
import { Workspace } from './workspace.entity';
import { ProjectType } from './project_type.entity';
import { ProjectStatus } from './project_status.entity';
import { Milestone } from './milestone.entity';
import { ProjectAttachment } from './project_attachments.entity';
import { ProjectMember } from './project_members.entity';
import { Task } from './task.entity';

@Entity({ name: SCHEMA_NAMES.PROJECTS })
export class Project extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_projects_workspace_id')
    @Column({ name: 'workspace_id', type: 'uuid' })
    workspace_id!: string;

    @Column({ name: 'project_type_id', type: 'uuid', nullable: true })
    project_type_id!: string | null;

    @Index('idx_projects_status_id')
    @Column({ name: 'project_status_id', type: 'uuid', nullable: true })
    project_status_id!: string | null;

    @Column({ type: 'varchar', length: 150 })
    name!: string;

    @Index('idx_projects_key')
    @Column({ type: 'varchar', length: 20 })
    key!: string;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    // DATE dikembalikan driver pg sebagai string 'YYYY-MM-DD'
    @Column({ type: 'date', nullable: true })
    start_date!: string | null;

    @Column({ type: 'date', nullable: true })
    end_date!: string | null;

    @ManyToOne(() => Workspace, (w) => w.projects, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workspace_id' })
    workspace!: Relation<Workspace>;

    @ManyToOne(() => ProjectType, (t) => t.projects, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'project_type_id' })
    project_type!: Relation<ProjectType> | null;

    @ManyToOne(() => ProjectStatus, (s) => s.projects, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'project_status_id' })
    project_status!: Relation<ProjectStatus> | null;

    @OneToMany(() => ProjectMember, (pm) => pm.project)
    members!: Relation<ProjectMember>[];

    @OneToMany(() => ProjectAttachment, (a) => a.project)
    attachments!: Relation<ProjectAttachment>[];

    @OneToMany(() => Milestone, (m) => m.project)
    milestones!: Relation<Milestone>[];

    @OneToMany(() => Task, (t) => t.project)
    tasks!: Relation<Task>[];
}
