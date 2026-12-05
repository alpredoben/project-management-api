import { Entity, PrimaryGeneratedColumn, Column, Index, OneToMany, Relation } from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Project } from './project.entity';

@Entity({ name: SCHEMA_NAMES.PROJECT_STATUS })
export class ProjectStatus extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 100 })
    name!: string;

    @Column({ type: 'varchar', length: 7, default: '#FFFFFF', nullable: true })
    color_code!: string | null;

    @Index('idx_project_status_order')
    @Column({ type: 'int', default: 0, nullable: true })
    sequence_order!: number | null;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @OneToMany(() => Project, (p) => p.project_status)
    projects!: Relation<Project>[];
}
