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
import { Workspace } from './workspace.entity';
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';

@Entity({ name: SCHEMA_NAMES.ACTIVITY_LOGS })
@Index('idx_activity_logs_entity', ['entity_type', 'entity_id'])
export class ActivityLog extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_activity_logs_workspace_id')
    @Column({ name: 'workspace_id', type: 'uuid', nullable: true })
    workspace_id!: string | null;

    @Index('idx_activity_logs_user_id')
    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    user_id!: string | null;

    @Column({ type: 'varchar', length: 100 })
    action!: string;

    @Column({ type: 'varchar', length: 50 })
    entity_type!: string;

    @Column({ type: 'uuid' })
    entity_id!: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata!: Record<string, unknown> | null;

    @Column({ type: 'varchar', length: 45, nullable: true })
    ip_address!: string | null;

    @ManyToOne(() => Workspace, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workspace_id' })
    workspace!: Relation<Workspace> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User> | null;
}
