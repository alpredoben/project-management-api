import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    Index,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Task } from './task.entity';

@Entity({ name: SCHEMA_NAMES.TASK_ASSIGNEES })
@Index('uq_task_assignees_active', ['task_id', 'user_id'], {
    unique: true,
    where: '"deleted_at" IS NULL',
})
@Index('idx_task_assignees_user_active', ['user_id', 'task_id'], {
    where: '"deleted_at" IS NULL',
})
export class TaskAssignee extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'task_id', type: 'uuid' })
    task_id!: string;

    @Column({ name: 'user_id', type: 'uuid' })
    user_id!: string;

    @Column({
        type: 'timestamp with time zone',
        default: () => 'CURRENT_TIMESTAMP',
        nullable: true,
    })
    assigned_at!: Date | null;

    @ManyToOne(() => Task, (t) => t.task_assigners, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'task_id' })
    task!: Relation<Task>;

    @ManyToOne(() => User, (u) => u.task_assignments, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User>;
}
