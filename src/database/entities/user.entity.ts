import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToMany,
    Index,
    OneToMany,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { Role } from './role.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { WorkspaceMember } from './workspace_members.entity';
import { ProjectMember } from './project_members.entity';
import { TaskAssignee } from './task_assignees.entity';

@Entity({ name: SCHEMA_NAMES.USER })
@Index('idx_users_nip_unique', ['nip'], { unique: true, where: '"nip" IS NOT NULL' })
export class User extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 150 })
    name!: string;

    @Column({ type: 'varchar', length: 150, unique: true })
    email!: string;

    @Column({ type: 'varchar', length: 50, nullable: true })
    nip!: string | null;

    @Column({ type: 'varchar', length: 150, nullable: true })
    phone_number!: string | null;

    // select: false -> tidak ikut ter-load kecuali diminta eksplisit (addSelect)
    @Column({ type: 'varchar', length: 255, select: false })
    password!: string;

    @Column({ type: 'text', nullable: true })
    avatar_url!: string | null;

    @Column({ type: 'boolean', default: true, nullable: true })
    is_active!: boolean;

    @Column({ type: 'boolean', default: true })
    is_email_verified!: boolean;

    // Menyimpan HASH token, bukan token mentah
    @Column({ type: 'varchar', length: 64, nullable: true, select: false })
    email_verification_token!: string | null;

    @Column({ type: 'timestamp with time zone', nullable: true })
    email_verification_expires_at!: Date | null;

    @Column({ type: 'varchar', length: 64, nullable: true, select: false })
    password_reset_token!: string | null;

    @Column({ type: 'timestamp with time zone', nullable: true })
    password_reset_expires_at!: Date | null;

    @Column({ type: 'varchar', length: 64, nullable: true, select: false })
    refresh_token!: string | null;

    @Column({ type: 'timestamp with time zone', nullable: true })
    refresh_token_expires_at!: Date | null;

    @Column({ type: 'timestamp with time zone', nullable: true })
    last_login_at!: Date | null;

    @ManyToMany(() => Role, (role) => role.users)
    roles!: Role[];

    @OneToMany(() => WorkspaceMember, (wm) => wm.user)
    workspace_members!: Relation<WorkspaceMember>[];

    @OneToMany(() => ProjectMember, (pm) => pm.user)
    project_memberships!: Relation<ProjectMember>[];

    @OneToMany(() => TaskAssignee, (ta) => ta.user)
    task_assignments!: Relation<TaskAssignee>[];
}
