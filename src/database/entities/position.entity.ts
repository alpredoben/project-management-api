import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Relation } from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { WorkspaceMember } from './workspace_members.entity';

@Entity({ name: SCHEMA_NAMES.POSITIONS })
export class Position extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 150, nullable: false })
    name!: string;

    @Column({ type: 'varchar', length: 150, nullable: false })
    slug!: string;

    @OneToMany(() => WorkspaceMember, (wm) => wm.position)
    workspace_members!: Relation<WorkspaceMember>[];
}
