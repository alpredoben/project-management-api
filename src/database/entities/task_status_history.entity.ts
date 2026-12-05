import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    Relation,
} from 'typeorm';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Task } from './task.entity';
import { TaskStatus } from './task_status.entity';

@Entity({ name: SCHEMA_NAMES.TASK_STATUS_HISTORIES })
@Index('idx_task_status_histories_task', ['task_id', 'changed_at'])
@Index('idx_task_status_histories_idem', ['task_id', 'idempotency_key'], {
    unique: true,
    where: '"idempotency_key" IS NOT NULL',
})
export class TaskStatusHistory {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'task_id', type: 'uuid' })
    task_id!: string;

    @Column({ name: 'from_status_id', type: 'uuid', nullable: true })
    from_status_id!: string | null;

    @Column({ name: 'to_status_id', type: 'uuid', nullable: true })
    to_status_id!: string | null;

    @Column({ name: 'changed_by', type: 'uuid', nullable: true })
    changed_by!: string | null;

    @Column({ type: 'timestamp with time zone', default: () => 'now()' })
    changed_at!: Date;

    // Kunci idempotensi: request ulang dengan key sama tidak membuat histori ganda
    @Column({ type: 'varchar', length: 64, nullable: true })
    idempotency_key!: string | null;

    @ManyToOne(() => Task, (t) => t.status_histories, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'task_id' })
    task!: Relation<Task>;

    @ManyToOne(() => TaskStatus, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'from_status_id' })
    from_status!: Relation<TaskStatus> | null;

    @ManyToOne(() => TaskStatus, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'to_status_id' })
    to_status!: Relation<TaskStatus> | null;
}
