import { Entity, PrimaryGeneratedColumn, Column, Index, OneToMany, Relation } from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { Task } from './task.entity';

@Entity({ name: SCHEMA_NAMES.TASK_STATUS })
export class TaskStatus extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 100 })
    name!: string;

    @Column({ type: 'varchar', length: 7, default: '#FFFFFF', nullable: true })
    color_code!: string | null;

    @Index('idx_task_status_order')
    @Column({ type: 'int', default: 0, nullable: true })
    sequence_order!: number | null;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @OneToMany(() => Task, (t) => t.task_status)
    tasks!: Relation<Task>[];
}
