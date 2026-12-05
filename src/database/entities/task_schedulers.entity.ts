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
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Task } from './task.entity';

@Entity({ name: SCHEMA_NAMES.TASK_SCHEDULERS })
@Index('idx_task_schedulers_time_range', ['start_time', 'end_time'])
export class TaskScheduler extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_task_schedulers_task_id')
    @Column({ name: 'task_id', type: 'uuid', nullable: true })
    task_id!: string | null;

    @Index('idx_task_schedulers_user_id')
    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    user_id!: string | null;

    @Column({ type: 'timestamp with time zone' })
    start_time!: Date;

    @Column({ type: 'timestamp with time zone' })
    end_time!: Date;

    // NUMERIC dikembalikan driver pg sebagai string
    @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, nullable: true })
    actual_hours!: string | null;

    @Column({ type: 'varchar', length: 50, default: 'scheduled', nullable: true })
    status!: string | null;

    @Column({ type: 'text', nullable: true })
    notes!: string | null;

    @ManyToOne(() => Task, (t) => t.schedulers, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'task_id' })
    task!: Relation<Task> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User> | null;
}
