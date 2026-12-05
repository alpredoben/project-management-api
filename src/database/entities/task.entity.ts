import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    OneToMany,
    Index,
    VersionColumn,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Project } from './project.entity';
import { Milestone } from './milestone.entity';
import { TaskType } from './task_type.entity';
import { TaskStatus } from './task_status.entity';
import { TaskAssignee } from './task_assignees.entity';
import { TaskAttachment } from './task_attachments.entity';
import { TaskScheduler } from './task_schedulers.entity';
import { TaskComment } from './task_comments.entity';
import { TaskLike } from './task_likes.entity';
import { TaskStatusHistory } from './task_status_history.entity';

@Entity({ name: SCHEMA_NAMES.TASKS })
@Index('idx_tasks_project_status', ['project_id', 'task_status_id'])
export class Task extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'project_id', type: 'uuid' })
    project_id!: string;

    @Index('idx_tasks_milestone_id')
    @Column({ name: 'milestone_id', type: 'uuid', nullable: true })
    milestone_id!: string | null;

    @Column({ name: 'task_type_id', type: 'uuid', nullable: true })
    task_type_id!: string | null;

    @Index('idx_tasks_status_id')
    @Column({ name: 'task_status_id', type: 'uuid', nullable: true })
    task_status_id!: string | null;

    @Index('idx_tasks_task_key')
    @Column({ type: 'varchar', length: 50 })
    task_key!: string;

    @Column({ type: 'varchar', length: 255 })
    title!: string;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @Column({ type: 'varchar', length: 50, default: 'medium', nullable: true })
    priority!: string | null;

    // NUMERIC dikembalikan driver pg sebagai string
    @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, nullable: true })
    estimated_hours!: string | null;

    @Column({ type: 'timestamp with time zone', nullable: true })
    start_date!: Date | null;

    @Column({ type: 'timestamp with time zone', nullable: true })
    end_date!: Date | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    mom_number!: string | null;

    @Column({ type: 'date', nullable: true })
    mom_date!: string | null;

    // Optimistic locking: otomatis naik tiap save(); update dengan versi usang akan gagal dicek di service
    @VersionColumn({ name: 'version', type: 'int', default: 1 })
    version!: number;

    @ManyToOne(() => Project, (p) => p.tasks, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'project_id' })
    project!: Relation<Project>;

    @ManyToOne(() => Milestone, (m) => m.tasks, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'milestone_id' })
    milestone!: Relation<Milestone> | null;

    @ManyToOne(() => TaskType, (t) => t.tasks, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'task_type_id' })
    task_type!: Relation<TaskType> | null;

    @ManyToOne(() => TaskStatus, (s) => s.tasks, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'task_status_id' })
    task_status!: Relation<TaskStatus> | null;

    @OneToMany(() => TaskAssignee, (a) => a.task)
    task_assigners!: Relation<TaskAssignee>[];

    @OneToMany(() => TaskScheduler, (s) => s.task)
    schedulers!: Relation<TaskScheduler>[];

    @OneToMany(() => TaskAttachment, (a) => a.task)
    attachments!: Relation<TaskAttachment>[];

    @OneToMany(() => TaskComment, (c) => c.task)
    comments!: Relation<TaskComment>[];

    @OneToMany(() => TaskLike, (l) => l.task)
    likes!: Relation<TaskLike>[];

    @OneToMany(() => TaskStatusHistory, (h) => h.task)
    status_histories!: Relation<TaskStatusHistory>[];
}
