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

@Entity({ name: SCHEMA_NAMES.PROJECT_ATTACHMENTS })
export class ProjectAttachment extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_project_attachments_project_id')
    @Column({ name: 'project_id', type: 'uuid', nullable: true })
    project_id!: string | null;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @Column({ type: 'varchar', length: 255 })
    file_name!: string;

    @Column({ type: 'text' })
    file_url!: string;

    // BIGINT dikembalikan driver pg sebagai string
    @Column({ type: 'bigint', nullable: true, default: null })
    file_size!: number | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    file_type!: string | null;

    @Column({ name: 'uploaded_by', type: 'uuid', nullable: true })
    uploaded_by!: string | null;

    @ManyToOne(() => Project, (p) => p.attachments, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'project_id' })
    project!: Relation<Project> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'uploaded_by' })
    uploader!: Relation<User> | null;
}
