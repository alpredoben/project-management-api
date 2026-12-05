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
import { Task } from './task.entity';
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';

@Entity({ name: SCHEMA_NAMES.TASK_LIKES })
export class TaskLike extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_task_likes_task_id')
    @Column({ name: 'task_id', type: 'uuid', nullable: true })
    task_id!: string | null;

    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    user_id!: string | null;

    @ManyToOne(() => Task, (t) => t.likes, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'task_id' })
    task!: Relation<Task> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User> | null;
}
