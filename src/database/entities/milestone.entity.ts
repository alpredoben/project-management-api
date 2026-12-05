import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    Index,
    OneToMany,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { Project } from './project.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Task } from './task.entity';

@Entity({ name: SCHEMA_NAMES.MILESTONES })
@Index(['project_id'])
export class Milestone extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_milestones_project_id')
    @Column({ name: 'project_id', type: 'uuid', nullable: true })
    project_id!: string | null;

    @Column({ type: 'varchar', length: 150 })
    title!: string;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @Column({ type: 'varchar', length: 50, default: 'open', nullable: true })
    status!: string | null;

    @ManyToOne(() => Project, (p) => p.milestones, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'project_id' })
    project!: Relation<Project> | null;

    @OneToMany(() => Task, (t) => t.milestone)
    tasks!: Relation<Task>[];
}
