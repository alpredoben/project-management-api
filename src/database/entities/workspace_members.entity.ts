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
import { Workspace } from './workspace.entity';
import { Position } from './position.entity';
import { Role } from './role.entity';

@Entity({ name: SCHEMA_NAMES.WORKSPACE_MEMBERS })
@Index('uq_workspace_members_active', ['workspace_id', 'user_id'], {
    unique: true,
    where: '"deleted_at" IS NULL',
})
@Index('idx_workspace_members_user_active', ['user_id', 'workspace_id'], {
    where: '"deleted_at" IS NULL',
})
export class WorkspaceMember extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'workspace_id', type: 'uuid' })
    workspace_id!: string;

    @Column({ name: 'user_id', type: 'uuid' })
    user_id!: string;

    @Index('idx_workspace_members_position_id')
    @Column({ name: 'position_id', type: 'uuid', nullable: true })
    position_id!: string | null;

    @Column({ name: 'role_id', type: 'uuid', nullable: true })
    role_id!: string | null;

    @Column({
        name: 'joined_at',
        type: 'timestamp with time zone',
        default: () => 'CURRENT_TIMESTAMP',
    })
    joined_at!: Date;

    @ManyToOne(() => Workspace, (w) => w.members, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workspace_id' })
    workspace!: Relation<Workspace>;

    @ManyToOne(() => User, (u) => u.workspace_members, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User>;

    @ManyToOne(() => Role, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'role_id' })
    role!: Relation<Role> | null;

    @ManyToOne(() => Position, (p) => p.workspace_members, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'position_id' })
    position!: Relation<Position> | null;
}
